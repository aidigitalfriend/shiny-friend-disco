import express from 'express';
import rateLimit from 'express-rate-limit';
import { exec } from 'child_process';
import { promisify } from 'util';
import fetch from 'node-fetch';

const execAsync = promisify(exec);
const router = express.Router();

// ============================================
// MIDDLEWARE
// ============================================

// Rate limiting for tools (stricter than general API)
const toolLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 tool requests per windowMs
  message: {
    success: false,
    message: 'Tool usage rate limit exceeded, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting to all tool routes
router.use(toolLimiter);

// ============================================
// WHOIS LOOKUP
// ============================================

router.post('/whois-lookup', async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Domain name is required'
      });
    }

    // Clean domain name
    const cleanDomain = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '');

    const whoisApiKey = process.env.WHOIS_API_KEY;

    if (!whoisApiKey) {
      return res.status(500).json({
        success: false,
        error: 'WHOIS API key not configured'
      });
    }

    // Use whois command line tool
    try {
      const { stdout } = await execAsync(`whois ${cleanDomain}`);
      res.json({
        success: true,
        data: {
          domain: cleanDomain,
          whois: stdout
        }
      });
    } catch (execError) {
      // Fallback to API if whois command fails
      const response = await fetch(`https://api.apilayer.com/whois/query?domain=${encodeURIComponent(cleanDomain)}`, {
        headers: {
          'apikey': whoisApiKey
        }
      });

      if (!response.ok) {
        throw new Error(`WHOIS API returned ${response.status}`);
      }

      const data = await response.json();
      res.json({
        success: true,
        data: {
          domain: cleanDomain,
          whois: data
        }
      });
    }
  } catch (error) {
    console.error('WHOIS lookup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform WHOIS lookup'
    });
  }
});

// ============================================
// DOMAIN REPUTATION
// ============================================

router.post('/domain-reputation', async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Domain name is required'
      });
    }

    const cleanDomain = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '')
      .split('/')[0];

    const apiKey = process.env.WHOIS_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: 'Domain Reputation API key not configured'
      });
    }

    const response = await fetch(`https://api.apilayer.com/domain_reputation/${encodeURIComponent(cleanDomain)}`, {
      headers: {
        'apikey': apiKey
      }
    });

    if (!response.ok) {
      throw new Error(`Domain reputation API returned ${response.status}`);
    }

    const data = await response.json();
    res.json({
      success: true,
      data: {
        domain: cleanDomain,
        reputation: data
      }
    });
  } catch (error) {
    console.error('Domain reputation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check domain reputation'
    });
  }
});

// ============================================
// DNS LOOKUP
// ============================================

router.post('/dns-lookup', async (req, res) => {
  try {
    const { domain, type = 'A' } = req.body;

    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Domain name is required'
      });
    }

    const cleanDomain = domain.trim().toLowerCase();

    // Use dig command
    const { stdout } = await execAsync(`dig ${type} ${cleanDomain} +short`);
    const records = stdout.trim().split('\n').filter(line => line.length > 0);

    res.json({
      success: true,
      data: {
        domain: cleanDomain,
        type,
        records
      }
    });
  } catch (error) {
    console.error('DNS lookup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform DNS lookup'
    });
  }
});

// ============================================
// PING TEST
// ============================================

router.post('/ping-test', async (req, res) => {
  try {
    const { host } = req.body;

    if (!host || typeof host !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Host is required'
      });
    }

    const cleanHost = host.trim();

    // Use ping command (limit to 3 packets for safety)
    const { stdout } = await execAsync(`ping -c 3 ${cleanHost}`);

    res.json({
      success: true,
      data: {
        host: cleanHost,
        result: stdout
      }
    });
  } catch (error) {
    console.error('Ping test error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform ping test'
    });
  }
});

// ============================================
// PORT SCANNER
// ============================================

router.post('/port-scanner', async (req, res) => {
  try {
    const { host, ports = '80,443' } = req.body;

    if (!host || typeof host !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Host is required'
      });
    }

    const cleanHost = host.trim();
    const portList = ports.split(',').map(p => p.trim());

    // Use nmap if available, otherwise nc
    try {
      const { stdout } = await execAsync(`nmap -p ${ports} ${cleanHost} --open`);
      res.json({
        success: true,
        data: {
          host: cleanHost,
          ports: portList,
          result: stdout
        }
      });
    } catch (nmapError) {
      // Fallback to nc (netcat)
      const results = [];
      for (const port of portList) {
        try {
          await execAsync(`nc -z -w1 ${cleanHost} ${port}`);
          results.push({ port: parseInt(port), status: 'open' });
        } catch {
          results.push({ port: parseInt(port), status: 'closed' });
        }
      }

      res.json({
        success: true,
        data: {
          host: cleanHost,
          ports: results
        }
      });
    }
  } catch (error) {
    console.error('Port scanner error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform port scan'
    });
  }
});

// ============================================
// SSL CHECKER
// ============================================

router.post('/ssl-checker', async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Domain name is required'
      });
    }

    const cleanDomain = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '');

    // Use openssl to check SSL certificate
    const { stdout } = await execAsync(`echo | openssl s_client -servername ${cleanDomain} -connect ${cleanDomain}:443 2>/dev/null | openssl x509 -noout -dates -subject -issuer`);

    res.json({
      success: true,
      data: {
        domain: cleanDomain,
        ssl_info: stdout
      }
    });
  } catch (error) {
    console.error('SSL checker error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check SSL certificate'
    });
  }
});

// ============================================
// TRACEROUTE
// ============================================

router.post('/traceroute', async (req, res) => {
  try {
    const { host } = req.body;

    if (!host || typeof host !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Host is required'
      });
    }

    const cleanHost = host.trim();

    // Use traceroute command
    const { stdout } = await execAsync(`traceroute -m 15 ${cleanHost}`);

    res.json({
      success: true,
      data: {
        host: cleanHost,
        trace: stdout
      }
    });
  } catch (error) {
    console.error('Traceroute error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform traceroute'
    });
  }
});

// ============================================
// HASH CALCULATOR
// ============================================

router.post('/hash', async (req, res) => {
  try {
    const { text, algorithm = 'sha256' } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Text is required'
      });
    }

    // Use openssl to calculate hash
    const { stdout } = await execAsync(`echo -n "${text.replace(/"/g, '\\"')}" | openssl dgst -${algorithm}`);

    res.json({
      success: true,
      data: {
        text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
        algorithm,
        hash: stdout.trim().split('= ')[1]
      }
    });
  } catch (error) {
    console.error('Hash calculation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate hash'
    });
  }
});

// ============================================
// IP GEOLOCATION
// ============================================

router.post('/ip-geolocation', async (req, res) => {
  try {
    const { ip } = req.body;

    if (!ip || typeof ip !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'IP address is required'
      });
    }

    const apiKey = process.env.IPGEOLOCATION_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: 'IP Geolocation API key not configured'
      });
    }

    const response = await fetch(`https://api.ipgeolocation.io/ipgeo?apiKey=${apiKey}&ip=${encodeURIComponent(ip)}`);

    if (!response.ok) {
      throw new Error(`IP Geolocation API returned ${response.status}`);
    }

    const data = await response.json();
    res.json({
      success: true,
      data: {
        ip,
        location: data
      }
    });
  } catch (error) {
    console.error('IP geolocation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to geolocate IP'
    });
  }
});

// ============================================
// MAC LOOKUP
// ============================================

router.post('/mac-lookup', async (req, res) => {
  try {
    const { mac } = req.body;

    if (!mac || typeof mac !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'MAC address is required'
      });
    }

    const cleanMac = mac.trim().toUpperCase().replace(/[:-]/g, '');

    // Use macvendors API (free tier)
    const response = await fetch(`https://api.macvendors.com/${cleanMac}`);

    if (!response.ok) {
      throw new Error(`MAC lookup API returned ${response.status}`);
    }

    const vendor = await response.text();
    res.json({
      success: true,
      data: {
        mac: cleanMac,
        vendor
      }
    });
  } catch (error) {
    console.error('MAC lookup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to lookup MAC address'
    });
  }
});

// ============================================
// THREAT INTELLIGENCE
// ============================================

router.post('/threat-intelligence', async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query is required'
      });
    }

    const apiKey = process.env.VIRUSTOTAL_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: 'VirusTotal API key not configured'
      });
    }

    // Check if it's an IP, domain, or hash
    const isIP = /^(\d{1,3}\.){3}\d{1,3}$/.test(query);
    const isDomain = /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(query);
    const isHash = /^[a-fA-F0-9]{32,64}$/.test(query);

    let endpoint;
    if (isIP) {
      endpoint = `ip_addresses/${query}`;
    } else if (isDomain) {
      endpoint = `domains/${query}`;
    } else if (isHash) {
      endpoint = `files/${query}`;
    } else {
      return res.status(400).json({
        success: false,
        error: 'Query must be an IP address, domain, or file hash'
      });
    }

    const response = await fetch(`https://www.virustotal.com/api/v3/${endpoint}`, {
      headers: {
        'x-apikey': apiKey
      }
    });

    if (!response.ok) {
      throw new Error(`VirusTotal API returned ${response.status}`);
    }

    const data = await response.json();
    res.json({
      success: true,
      data: {
        query,
        type: isIP ? 'ip' : isDomain ? 'domain' : 'hash',
        analysis: data.data.attributes
      }
    });
  } catch (error) {
    console.error('Threat intelligence error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform threat intelligence check'
    });
  }
});

// ============================================
// WEBSITE CATEGORIZATION
// ============================================

router.post('/website-categorization', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'URL is required'
      });
    }

    const apiKey = process.env.WEBSITE_CATEGORIZATION_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: 'Website categorization API key not configured'
      });
    }

    const response = await fetch(`https://website-categorization.whoisxmlapi.com/api/v2?apiKey=${apiKey}&url=${encodeURIComponent(url)}`);

    if (!response.ok) {
      throw new Error(`Website categorization API returned ${response.status}`);
    }

    const data = await response.json();
    res.json({
      success: true,
      data: {
        url,
        categories: data
      }
    });
  } catch (error) {
    console.error('Website categorization error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to categorize website'
    });
  }
});

// ============================================
// DOMAIN AVAILABILITY
// ============================================

router.post('/domain-availability', async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Domain name is required'
      });
    }

    const cleanDomain = domain.trim().toLowerCase();

    const apiKey = process.env.DOMAIN_AVAILABILITY_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: 'Domain availability API key not configured'
      });
    }

    const response = await fetch(`https://domain-availability.whoisxmlapi.com/api/v2?apiKey=${apiKey}&domainName=${encodeURIComponent(cleanDomain)}`);

    if (!response.ok) {
      throw new Error(`Domain availability API returned ${response.status}`);
    }

    const data = await response.json();
    res.json({
      success: true,
      data: {
        domain: cleanDomain,
        availability: data
      }
    });
  } catch (error) {
    console.error('Domain availability error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check domain availability'
    });
  }
});

// ============================================
// DOMAIN RESEARCH
// ============================================

router.post('/domain-research', async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Domain name is required'
      });
    }

    const cleanDomain = domain.trim().toLowerCase();

    const apiKey = process.env.DOMAIN_RESEARCH_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: 'Domain research API key not configured'
      });
    }

    const response = await fetch(`https://domain-research.whoisxmlapi.com/api/v2?apiKey=${apiKey}&domainName=${encodeURIComponent(cleanDomain)}`);

    if (!response.ok) {
      throw new Error(`Domain research API returned ${response.status}`);
    }

    const data = await response.json();
    res.json({
      success: true,
      data: {
        domain: cleanDomain,
        research: data
      }
    });
  } catch (error) {
    console.error('Domain research error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform domain research'
    });
  }
});

// ============================================
// DNS LOOKUP ADVANCED
// ============================================

router.post('/dns-lookup-advanced', async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Domain name is required'
      });
    }

    const cleanDomain = domain.trim().toLowerCase();

    // Get all DNS records
    const { stdout } = await execAsync(`dig ${cleanDomain} ANY +noall +answer`);

    res.json({
      success: true,
      data: {
        domain: cleanDomain,
        records: stdout
      }
    });
  } catch (error) {
    console.error('DNS lookup advanced error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform advanced DNS lookup'
    });
  }
});

// ============================================
// IP NETBLOCKS
// ============================================

router.post('/ip-netblocks', async (req, res) => {
  try {
    const { ip } = req.body;

    if (!ip || typeof ip !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'IP address is required'
      });
    }

    const apiKey = process.env.IP_NETBLOCKS_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        error: 'IP Netblocks API key not configured'
      });
    }

    const response = await fetch(`https://ip-netblocks.whoisxmlapi.com/api/v2?apiKey=${apiKey}&ip=${encodeURIComponent(ip)}`);

    if (!response.ok) {
      throw new Error(`IP Netblocks API returned ${response.status}`);
    }

    const data = await response.json();
    res.json({
      success: true,
      data: {
        ip,
        netblocks: data
      }
    });
  } catch (error) {
    console.error('IP netblocks error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get IP netblocks'
    });
  }
});

// ============================================
// SPEED TEST
// ============================================

router.post('/speed-test', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'URL is required'
      });
    }

    // Use curl to measure response time
    const { stdout } = await execAsync(`curl -o /dev/null -s -w "%{time_total}" ${url}`);

    res.json({
      success: true,
      data: {
        url,
        response_time_seconds: parseFloat(stdout.trim())
      }
    });
  } catch (error) {
    console.error('Speed test error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform speed test'
    });
  }
});

// ============================================
// API TESTER
// ============================================

router.post('/api-tester', async (req, res) => {
  try {
    const { url, method = 'GET', headers = {}, body } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'URL is required'
      });
    }

    const requestOptions = {
      method: method.toUpperCase(),
      headers: {
        'User-Agent': 'OneLastAI-Tool/1.0',
        ...headers
      }
    };

    if (body && (method.toUpperCase() === 'POST' || method.toUpperCase() === 'PUT' || method.toUpperCase() === 'PATCH')) {
      requestOptions.body = typeof body === 'string' ? body : JSON.stringify(body);
      requestOptions.headers['Content-Type'] = 'application/json';
    }

    const startTime = Date.now();
    const response = await fetch(url, requestOptions);
    const endTime = Date.now();

    const responseHeaders = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    let responseBody;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      responseBody = await response.json();
    } else {
      responseBody = await response.text();
    }

    res.json({
      success: true,
      data: {
        url,
        method: method.toUpperCase(),
        status: response.status,
        statusText: response.statusText,
        responseTime: endTime - startTime,
        headers: responseHeaders,
        body: responseBody
      }
    });
  } catch (error) {
    console.error('API tester error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to test API endpoint'
    });
  }
});

export default router;