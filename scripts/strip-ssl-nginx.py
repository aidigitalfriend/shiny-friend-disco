#!/usr/bin/env python3
"""Strip SSL blocks from nginx configs for Cloudflare setup.
Keeps only port 80 server blocks. Removes duplicate port 80 blocks
that resulted from SSL blocks being stripped."""

import re
import os
import sys

NGINX_DIR = os.path.join(os.path.dirname(__file__), '..', 'nginx')
OUT_DIR = '/tmp/nginx-cloudflare'
os.makedirs(OUT_DIR, exist_ok=True)

SSL_KEYWORDS = [
    'ssl_certificate', 'ssl_protocols', 'ssl_prefer_server_ciphers',
    'ssl_ciphers', 'ssl_session', 'ssl_stapling', 'ssl_trusted_certificate',
    'resolver ', 'include /etc/letsencrypt'
]

for fname in sorted(os.listdir(NGINX_DIR)):
    if not fname.endswith('.conf'):
        continue
    
    filepath = os.path.join(NGINX_DIR, fname)
    with open(filepath) as f:
        content = f.read()
    
    # Parse into server blocks
    # Strategy: find all server { ... } blocks, keep only port-80 ones,
    # and if there are two port-80 blocks, keep the one with more content (the main one)
    
    blocks = []
    i = 0
    lines = content.split('\n')
    current_block = []
    in_server = False
    brace_depth = 0
    comments_before = []
    
    for line in lines:
        stripped = line.strip()
        
        if not in_server:
            if stripped.startswith('server') and '{' in stripped:
                in_server = True
                brace_depth = stripped.count('{') - stripped.count('}')
                current_block = comments_before + [line]
                comments_before = []
            elif stripped.startswith('#') or stripped == '':
                comments_before.append(line)
            else:
                comments_before.append(line)
        else:
            current_block.append(line)
            brace_depth += stripped.count('{') - stripped.count('}')
            if brace_depth <= 0:
                blocks.append('\n'.join(current_block))
                current_block = []
                in_server = False
                brace_depth = 0
                comments_before = []
    
    # Classify blocks
    port80_blocks = []
    port443_blocks = []
    
    for block in blocks:
        if 'listen 443' in block or 'ssl_certificate' in block:
            port443_blocks.append(block)
        else:
            port80_blocks.append(block)
    
    # For 443 blocks, convert them to port 80 (strip SSL lines, change listen)
    converted_443 = []
    for block in port443_blocks:
        block_lines = block.split('\n')
        new_lines = []
        has_listen_80 = False
        for bline in block_lines:
            stripped_b = bline.strip()
            # Skip SSL lines
            if any(kw in stripped_b for kw in SSL_KEYWORDS):
                continue
            # Convert listen 443 ssl to listen 80
            if 'listen 443' in stripped_b:
                continue  # We'll rely on existing listen 80 or add one
            if 'listen [::]:443' in stripped_b:
                continue
            new_lines.append(bline)
        converted_443.append('\n'.join(new_lines))
    
    # Determine final output
    # If there's a port-80 redirect block AND a converted-443 main block,
    # keep the redirect as-is and the main block with listen 80
    
    # For simple redirect-only configs (like app.onelastai.co), just keep port 80 block
    if fname == 'app.onelastai.co.conf':
        output = """# app.onelastai.co → REDIRECT to studio.onelastai.co
server {
    listen 80;
    listen [::]:80;
    server_name app.onelastai.co;
    return 301 https://studio.onelastai.co$request_uri;
}
"""
    else:
        # For main configs: keep port-80 redirect block if small,
        # then use the bigger block (converted 443) as main
        result_parts = []
        
        for block in port80_blocks:
            # Check if it's a simple redirect
            if 'return 301' in block and block.count('location') == 0:
                # Simple redirect — skip it (Cloudflare handles HTTPS redirect)
                continue
            result_parts.append(block)
        
        if not result_parts and converted_443:
            # Only had a 443 block — use it with listen 80 added
            for block in converted_443:
                if 'listen 80' not in block:
                    # Add listen 80 after server {
                    block = block.replace('server {', 'server {\n    listen 80;\n    listen [::]:80;', 1)
                result_parts.append(block)
        elif not result_parts and port80_blocks:
            result_parts = port80_blocks
        
        # If we have result_parts but the biggest one has all the locations,
        # and a smaller one is just a redirect, keep both
        if not result_parts:
            result_parts = port80_blocks if port80_blocks else converted_443
        
        output = '\n\n'.join(result_parts) + '\n'
    
    outpath = os.path.join(OUT_DIR, fname)
    with open(outpath, 'w') as f:
        f.write(output)
    
    lines_count = output.count('\n')
    print(f"  {fname}: {lines_count} lines ({len(port80_blocks)} p80 + {len(port443_blocks)} p443 blocks)")

print(f"\nAll configs written to {OUT_DIR}/")
