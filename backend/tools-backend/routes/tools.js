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


// ============================================
// DOMAIN REPUTATION — ENHANCED SCAN
// Returns rich report format for DomainReputation service class
// ============================================

router.post('/domain-reputation/scan', async (req, res) => {
  try {
    const { domain, settings } = req.body;

    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Domain name is required'
      });
    }

    const cleanDomain = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '')
      .split('/')[0];

    const apiKey = process.env.WHOIS_API_KEY;

    // Gather data from multiple sources in parallel
    const results = await Promise.allSettled([
      // 1. Domain reputation API
      apiKey ? fetch(`https://api.apilayer.com/domain_reputation/${encodeURIComponent(cleanDomain)}`, {
        headers: { 'apikey': apiKey }
      }).then(r => r.json()) : Promise.resolve(null),

      // 2. WHOIS data for technical analysis
      execAsync(`whois ${cleanDomain}`).then(r => r.stdout).catch(() => ''),

      // 3. DNS records
      execAsync(`dig ANY ${cleanDomain} +short`).then(r => r.stdout).catch(() => ''),

      // 4. SSL certificate check
      execAsync(`echo | openssl s_client -connect ${cleanDomain}:443 -servername ${cleanDomain} 2>/dev/null | openssl x509 -noout -dates -subject -issuer 2>/dev/null`).then(r => r.stdout).catch(() => ''),
    ]);

    const [reputationResult, whoisResult, dnsResult, sslResult] = results;
    const reputationData = reputationResult.status === 'fulfilled' ? reputationResult.value : null;
    const whoisRaw = whoisResult.status === 'fulfilled' ? whoisResult.value : '';
    const dnsRaw = dnsResult.status === 'fulfilled' ? dnsResult.value : '';
    const sslRaw = sslResult.status === 'fulfilled' ? sslResult.value : '';

    // Parse WHOIS data
    const registrar = whoisRaw.match(/Registrar:\s*(.+)/i)?.[1]?.trim() || 'Unknown';
    const creationDate = whoisRaw.match(/Creation Date:\s*(.+)/i)?.[1]?.trim() || '';
    const nameservers = [...whoisRaw.matchAll(/Name Server:\s*(.+)/gi)].map(m => m[1].trim().toLowerCase());
    const domainAgeDays = creationDate ? Math.floor((Date.now() - new Date(creationDate).getTime()) / (1000 * 60 * 60 * 24)) : 0;

    // Parse SSL data
    const sslNotBefore = sslRaw.match(/notBefore=(.+)/)?.[1]?.trim() || '';
    const sslNotAfter = sslRaw.match(/notAfter=(.+)/)?.[1]?.trim() || '';
    const sslIssuer = sslRaw.match(/issuer=(.+)/)?.[1]?.trim() || '';
    const sslSubject = sslRaw.match(/subject=(.+)/)?.[1]?.trim() || '';
    const hasSSL = sslNotBefore.length > 0;

    // Calculate scores
    let overallScore = 50; // Base score
    const categories = [];
    const threats = [];
    const blacklists = [];

    // Domain age scoring
    const ageScore = domainAgeDays > 365 ? 90 : domainAgeDays > 180 ? 70 : domainAgeDays > 30 ? 50 : 20;
    categories.push({
      category: 'Domain Age',
      score: ageScore,
      weight: 0.15,
      status: ageScore > 60 ? 'safe' : ageScore > 40 ? 'suspicious' : 'dangerous',
      details: [
        `Domain is ${domainAgeDays} days old`,
        domainAgeDays > 365 ? 'Established domain' : 'Relatively new domain',
      ],
      lastChecked: new Date().toISOString(),
    });

    // SSL scoring
    const sslScore = hasSSL ? 85 : 10;
    categories.push({
      category: 'SSL Certificate',
      score: sslScore,
      weight: 0.2,
      status: hasSSL ? 'safe' : 'dangerous',
      details: hasSSL
        ? [`Valid SSL certificate`, `Issuer: ${sslIssuer}`, `Expires: ${sslNotAfter}`]
        : ['No SSL certificate detected — site may be insecure'],
      lastChecked: new Date().toISOString(),
    });

    if (!hasSSL) {
      threats.push({
        type: 'phishing',
        severity: 'medium',
        confidence: 60,
        description: 'No SSL certificate — data in transit is not encrypted',
        source: 'SSL Check',
        detectedAt: new Date().toISOString(),
        indicators: ['Missing HTTPS'],
        mitigations: ['Install an SSL certificate'],
      });
    }

    // DNS health scoring
    const dnsRecords = dnsRaw.trim().split('\n').filter(l => l.length > 0);
    const dnsScore = dnsRecords.length > 0 ? 80 : 30;
    categories.push({
      category: 'DNS Health',
      score: dnsScore,
      weight: 0.15,
      status: dnsRecords.length > 0 ? 'safe' : 'suspicious',
      details: [
        `${dnsRecords.length} DNS records found`,
        `Name servers: ${nameservers.length > 0 ? nameservers.join(', ') : 'Unknown'}`,
      ],
      lastChecked: new Date().toISOString(),
    });

    // Reputation from external API
    let trustScore = 50;
    if (reputationData && typeof reputationData === 'object') {
      // apilayer returns reputation_score or similar
      const apiScore = reputationData.reputation_score ?? reputationData.score ?? null;
      if (apiScore !== null) {
        trustScore = Math.round(Number(apiScore));
      }

      // Check for blacklist entries
      if (reputationData.blacklists) {
        for (const bl of (Array.isArray(reputationData.blacklists) ? reputationData.blacklists : [])) {
          blacklists.push({
            source: bl.source || 'Unknown',
            name: bl.name || bl.source || 'Unknown',
            listed: bl.listed || false,
            category: bl.category || 'general',
            reason: bl.reason || '',
            lastChecked: new Date().toISOString(),
          });
        }
      }
    }

    categories.push({
      category: 'Trust & Reputation',
      score: trustScore,
      weight: 0.25,
      status: trustScore > 60 ? 'safe' : trustScore > 40 ? 'suspicious' : 'dangerous',
      details: [
        `Trust score: ${trustScore}/100`,
        `Registrar: ${registrar}`,
      ],
      lastChecked: new Date().toISOString(),
    });

    // Nameserver diversity scoring
    const nsScore = nameservers.length >= 2 ? 80 : nameservers.length === 1 ? 50 : 20;
    categories.push({
      category: 'Infrastructure',
      score: nsScore,
      weight: 0.1,
      status: nsScore > 60 ? 'safe' : 'suspicious',
      details: [
        `${nameservers.length} nameserver(s) configured`,
        nameservers.length >= 2 ? 'Good DNS redundancy' : 'Limited DNS redundancy',
      ],
      lastChecked: new Date().toISOString(),
    });

    // Calculate weighted overall score
    const totalWeight = categories.reduce((sum, c) => sum + c.weight, 0);
    overallScore = Math.round(
      categories.reduce((sum, c) => sum + c.score * c.weight, 0) / totalWeight
    );

    // Determine risk level
    let riskLevel = 'low';
    if (overallScore < 25) riskLevel = 'critical';
    else if (overallScore < 40) riskLevel = 'high';
    else if (overallScore < 60) riskLevel = 'medium';
    else if (overallScore < 80) riskLevel = 'low';
    else riskLevel = 'very-low';

    // Build recommendations
    const recommendations = [];
    if (!hasSSL) {
      recommendations.push({
        id: 'ssl-missing',
        priority: 'high',
        title: 'Install SSL Certificate',
        description: 'Enable HTTPS to encrypt data in transit and improve trust.',
        category: 'security',
      });
    }
    if (domainAgeDays < 30) {
      recommendations.push({
        id: 'new-domain',
        priority: 'medium',
        title: 'New Domain Warning',
        description: 'Domain is very new. Exercise caution with sensitive data.',
        category: 'trust',
      });
    }
    if (nameservers.length < 2) {
      recommendations.push({
        id: 'dns-redundancy',
        priority: 'low',
        title: 'Improve DNS Redundancy',
        description: 'Configure at least 2 nameservers for reliability.',
        category: 'infrastructure',
      });
    }

    const report = {
      domain: cleanDomain,
      overallScore,
      riskLevel,
      lastScanned: new Date().toISOString(),
      scanDuration: 0, // Client will override with actual timing
      categories,
      threats,
      blacklists,
      reputation: {
        trustScore,
        popularityScore: 0,
        socialScore: 0,
        reviewScore: 0,
        sources: [],
        mentions: [],
        reviews: [],
      },
      technical: {
        domainAge: domainAgeDays,
        registrar,
        nameservers,
        ipAddress: dnsRecords[0] || '',
        hosting: {
          provider: 'Unknown',
          country: 'Unknown',
          asn: 0,
          organization: 'Unknown',
          type: 'unknown',
          reputation: 50,
        },
        dns: {
          healthScore: dnsScore,
          inconsistencies: [],
          wildcardDNS: false,
          fastFlux: false,
          suspiciousRecords: [],
        },
        subdomains: [],
        redirects: [],
        cookies: { totalCookies: 0, trackingCookies: 0, secureCookiePercentage: 0, sameSitePercentage: 0, thirdPartyCookies: 0, consentRequired: false },
      },
      ssl: {
        hasSSL,
        issuer: sslIssuer,
        subject: sslSubject,
        validFrom: sslNotBefore,
        validTo: sslNotAfter,
        daysUntilExpiry: sslNotAfter ? Math.floor((new Date(sslNotAfter).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 0,
        grade: hasSSL ? 'A' : 'F',
        protocols: [],
        vulnerabilities: [],
      },
      malware: { detected: false, scanners: [], lastScan: new Date().toISOString(), threats: [] },
      phishing: { detected: false, similarity: 0, targets: [], indicators: [], lastScan: new Date().toISOString() },
      content: { category: 'unknown', language: 'unknown', hasAdultContent: false, hasGambling: false, hasDrugs: false, hasViolence: false },
      network: { ipReputation: 50, sharedHosting: false, neighborDomains: 0, suspiciousNeighbors: 0 },
      historical: { scoreHistory: [], incidentHistory: [], ownershipChanges: [], significantEvents: [] },
      recommendations,
    };

    res.json({ success: true, report });
  } catch (error) {
    console.error('Domain reputation scan error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to scan domain reputation'
    });
  }
});


// ============================================
// DOMAIN REPUTATION — EXPORT
// Returns scan results in requested format
// ============================================

router.post('/domain-reputation/export', async (req, res) => {
  try {
    const { format, report } = req.body;

    if (!report || !format) {
      return res.status(400).json({
        success: false,
        message: 'Format and report data are required'
      });
    }

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="domain-reputation-${report.domain || 'report'}.json"`);
      return res.send(JSON.stringify(report, null, 2));
    }

    if (format === 'csv') {
      const rows = [
        ['Category', 'Score', 'Status', 'Weight'],
        ...(report.categories || []).map(c => [c.category, c.score, c.status, c.weight]),
        [],
        ['Metric', 'Value'],
        ['Domain', report.domain || ''],
        ['Overall Score', report.overallScore || 0],
        ['Risk Level', report.riskLevel || ''],
        ['Threats Found', (report.threats || []).length],
        ['Has SSL', report.ssl?.hasSSL ? 'Yes' : 'No'],
        ['Domain Age (days)', report.technical?.domainAge || 0],
        ['Registrar', report.technical?.registrar || ''],
      ];

      const csv = rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="domain-reputation-${report.domain || 'report'}.csv"`);
      return res.send(csv);
    }

    // PDF-like text export (plain text formatted report)
    const text = [
      `DOMAIN REPUTATION REPORT`,
      `========================`,
      `Domain: ${report.domain || 'Unknown'}`,
      `Overall Score: ${report.overallScore || 0}/100`,
      `Risk Level: ${report.riskLevel || 'Unknown'}`,
      `Scan Date: ${report.lastScanned || new Date().toISOString()}`,
      ``,
      `CATEGORY SCORES`,
      `---------------`,
      ...(report.categories || []).map(c => `${c.category}: ${c.score}/100 (${c.status})`),
      ``,
      `THREATS (${(report.threats || []).length})`,
      `-------`,
      ...(report.threats || []).map(t => `[${t.severity}] ${t.type}: ${t.description}`),
      ``,
      `SSL CERTIFICATE`,
      `---------------`,
      `Has SSL: ${report.ssl?.hasSSL ? 'Yes' : 'No'}`,
      report.ssl?.hasSSL ? `Issuer: ${report.ssl.issuer}` : '',
      report.ssl?.hasSSL ? `Valid To: ${report.ssl.validTo}` : '',
      ``,
      `RECOMMENDATIONS`,
      `---------------`,
      ...(report.recommendations || []).map(r => `[${r.priority}] ${r.title}: ${r.description}`),
    ].filter(Boolean).join('\n');

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="domain-reputation-${report.domain || 'report'}.txt"`);
    return res.send(text);
  } catch (error) {
    console.error('Domain reputation export error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export results'
    });
  }
});


// ============================================
// WHOIS LOOKUP — DOMAIN (Enhanced)
// Returns structured result for WHOISLookup service class
// ============================================

router.post('/whois-lookup/domain', async (req, res) => {
  try {
    const { domain, settings } = req.body;

    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Domain name is required'
      });
    }

    const cleanDomain = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/$/, '');

    // Run whois command
    let whoisRaw = '';
    try {
      const { stdout } = await execAsync(`whois ${cleanDomain}`);
      whoisRaw = stdout;
    } catch (execError) {
      // Fallback to API
      const whoisApiKey = process.env.WHOIS_API_KEY;
      if (whoisApiKey) {
        const response = await fetch(`https://api.apilayer.com/whois/query?domain=${encodeURIComponent(cleanDomain)}`, {
          headers: { 'apikey': whoisApiKey }
        });
        if (response.ok) {
          const data = await response.json();
          whoisRaw = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
        }
      }
    }

    if (!whoisRaw) {
      return res.status(404).json({ success: false, message: 'WHOIS data not found for this domain' });
    }

    // Parse WHOIS fields
    const parseField = (raw, patterns) => {
      for (const p of patterns) {
        const match = raw.match(p);
        if (match) return match[1].trim();
      }
      return '';
    };

    const registrarName = parseField(whoisRaw, [/Registrar:\s*(.+)/i, /registrar_name:\s*(.+)/i]);
    const registrarUrl = parseField(whoisRaw, [/Registrar URL:\s*(.+)/i]);
    const registrarAbuseEmail = parseField(whoisRaw, [/Registrar Abuse Contact Email:\s*(.+)/i]);
    const createdDate = parseField(whoisRaw, [/Creation Date:\s*(.+)/i, /created:\s*(.+)/i]);
    const updatedDate = parseField(whoisRaw, [/Updated Date:\s*(.+)/i, /changed:\s*(.+)/i]);
    const expiryDate = parseField(whoisRaw, [/Registry Expiry Date:\s*(.+)/i, /Expiration Date:\s*(.+)/i, /expires:\s*(.+)/i]);
    const registrantName = parseField(whoisRaw, [/Registrant Name:\s*(.+)/i]);
    const registrantOrg = parseField(whoisRaw, [/Registrant Organization:\s*(.+)/i, /Registrant Org:\s*(.+)/i]);
    const registrantCountry = parseField(whoisRaw, [/Registrant Country:\s*(.+)/i]);
    const registrantEmail = parseField(whoisRaw, [/Registrant Email:\s*(.+)/i]);

    const nameservers = [...whoisRaw.matchAll(/Name Server:\s*(.+)/gi)]
      .map(m => m[1].trim().toLowerCase());

    const statuses = [...whoisRaw.matchAll(/Domain Status:\s*(.+)/gi)]
      .map(m => m[1].trim());

    // Build structured result
    const result = {
      domain: cleanDomain,
      registrar: {
        name: registrarName || 'Unknown',
        url: registrarUrl || '',
        abuseEmail: registrarAbuseEmail || '',
        whoisServer: '',
      },
      registrant: {
        name: registrantName || 'REDACTED',
        organization: registrantOrg || '',
        email: registrantEmail || 'REDACTED',
        country: registrantCountry || '',
        state: '',
        city: '',
      },
      dates: {
        created: createdDate || '',
        updated: updatedDate || '',
        expires: expiryDate || '',
        registeredFor: createdDate && expiryDate
          ? `${Math.floor((new Date(expiryDate).getTime() - new Date(createdDate).getTime()) / (1000 * 60 * 60 * 24 * 365))} years`
          : '',
      },
      nameservers,
      statuses,
      domainInfo: {
        tld: cleanDomain.split('.').pop() || '',
        isAvailable: false,
        isPremium: false,
        isIDN: false,
      },
      security: {
        dnssec: whoisRaw.toLowerCase().includes('dnssec: signed') || whoisRaw.toLowerCase().includes('dnssec:yes'),
        privacyProtected: registrantName === '' || registrantName.toLowerCase().includes('redacted') || registrantName.toLowerCase().includes('privacy'),
      },
      raw: whoisRaw,
    };

    res.json({ success: true, result });
  } catch (error) {
    console.error('WHOIS domain lookup error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform WHOIS lookup'
    });
  }
});


// ============================================
// WHOIS LOOKUP — IP (IP address information)
// ============================================

router.post('/whois-lookup/ip', async (req, res) => {
  try {
    const { ip } = req.body;

    if (!ip || typeof ip !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'IP address is required'
      });
    }

    const cleanIP = ip.trim();

    // Validate IP format
    const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    const ipv6Pattern = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;
    if (!ipv4Pattern.test(cleanIP) && !ipv6Pattern.test(cleanIP)) {
      return res.status(400).json({ success: false, message: 'Invalid IP address format' });
    }

    // Gather IP info in parallel
    const results = await Promise.allSettled([
      // WHOIS for IP
      execAsync(`whois ${cleanIP}`).then(r => r.stdout).catch(() => ''),
      // Reverse DNS
      execAsync(`dig -x ${cleanIP} +short`).then(r => r.stdout.trim()).catch(() => ''),
      // Geolocation API (if available)
      process.env.IPGEOLOCATION_API_KEY
        ? fetch(`https://api.ipgeolocation.io/ipgeo?apiKey=${process.env.IPGEOLOCATION_API_KEY}&ip=${encodeURIComponent(cleanIP)}`)
            .then(r => r.ok ? r.json() : null)
            .catch(() => null)
        : Promise.resolve(null),
    ]);

    const whoisRaw = results[0].status === 'fulfilled' ? results[0].value : '';
    const reverseDNS = results[1].status === 'fulfilled' ? results[1].value : '';
    const geoData = results[2].status === 'fulfilled' ? results[2].value : null;

    // Parse WHOIS IP data
    const parseField = (raw, patterns) => {
      for (const p of patterns) {
        const match = raw.match(p);
        if (match) return match[1].trim();
      }
      return '';
    };

    const orgName = parseField(whoisRaw, [/OrgName:\s*(.+)/i, /org-name:\s*(.+)/i, /Organization:\s*(.+)/i]);
    const netRange = parseField(whoisRaw, [/NetRange:\s*(.+)/i, /inetnum:\s*(.+)/i]);
    const cidr = parseField(whoisRaw, [/CIDR:\s*(.+)/i]);
    const country = geoData?.country_name || parseField(whoisRaw, [/Country:\s*(.+)/i]);
    const city = geoData?.city || '';
    const region = geoData?.state_prov || '';
    const isp = geoData?.isp || orgName;

    const result = {
      ip: cleanIP,
      reverseDNS: reverseDNS || '',
      location: {
        country: country || 'Unknown',
        city: city || '',
        region: region || '',
        latitude: geoData?.latitude || 0,
        longitude: geoData?.longitude || 0,
        timezone: geoData?.time_zone?.name || '',
      },
      network: {
        range: netRange || '',
        cidr: cidr || '',
        organization: orgName || 'Unknown',
      },
      isp: {
        name: isp || 'Unknown',
        asn: parseField(whoisRaw, [/OriginAS:\s*(.+)/i, /origin:\s*(.+)/i]),
      },
      abuse: {
        email: parseField(whoisRaw, [/OrgAbuseEmail:\s*(.+)/i, /abuse-mailbox:\s*(.+)/i]),
        phone: parseField(whoisRaw, [/OrgAbusePhone:\s*(.+)/i]),
      },
      raw: whoisRaw,
    };

    res.json({ success: true, result });
  } catch (error) {
    console.error('WHOIS IP lookup error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform IP lookup'
    });
  }
});


// ============================================
// WHOIS LOOKUP — DNS (DNS record lookup)
// ============================================

router.post('/whois-lookup/dns', async (req, res) => {
  try {
    const { domain, recordType } = req.body;

    if (!domain || typeof domain !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Domain name is required'
      });
    }

    const cleanDomain = domain.trim().toLowerCase();
    const types = recordType ? [recordType] : ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME', 'SOA'];

    // Query all record types in parallel
    const dnsResults = await Promise.allSettled(
      types.map(async (type) => {
        try {
          const { stdout } = await execAsync(`dig ${type} ${cleanDomain} +short`);
          const values = stdout.trim().split('\n').filter(l => l.length > 0);
          return values.map(value => ({
            type,
            name: cleanDomain,
            value: value.trim(),
            ttl: 0,
          }));
        } catch {
          return [];
        }
      })
    );

    const records = dnsResults
      .filter(r => r.status === 'fulfilled')
      .flatMap(r => r.value);

    // Get authoritative nameservers
    let authoritative = [];
    try {
      const { stdout } = await execAsync(`dig NS ${cleanDomain} +short`);
      authoritative = stdout.trim().split('\n').filter(l => l.length > 0).map(ns => ns.trim());
    } catch { /* ignore */ }

    const result = {
      domain: cleanDomain,
      records,
      authoritative,
      totalRecords: records.length,
      queriedTypes: types,
    };

    res.json({ success: true, result });
  } catch (error) {
    console.error('WHOIS DNS lookup error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform DNS lookup'
    });
  }
});


// ============================================
// WHOIS LOOKUP — EXPORT
// Export WHOIS results in requested format
// ============================================

router.post('/whois-lookup/export', async (req, res) => {
  try {
    const { format, result } = req.body;

    if (!result || !format) {
      return res.status(400).json({
        success: false,
        message: 'Format and result data are required'
      });
    }

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="whois-${result.domain || 'report'}.json"`);
      return res.send(JSON.stringify(result, null, 2));
    }

    if (format === 'csv') {
      const rows = [
        ['Field', 'Value'],
        ['Domain', result.domain || ''],
        ['Registrar', result.registrar?.name || ''],
        ['Created', result.dates?.created || ''],
        ['Expires', result.dates?.expires || ''],
        ['Updated', result.dates?.updated || ''],
        ['Registrant', result.registrant?.name || ''],
        ['Organization', result.registrant?.organization || ''],
        ['Country', result.registrant?.country || ''],
        ['DNSSEC', result.security?.dnssec ? 'Yes' : 'No'],
        ['Privacy Protected', result.security?.privacyProtected ? 'Yes' : 'No'],
        [],
        ['Name Servers'],
        ...(result.nameservers || []).map(ns => ['', ns]),
        [],
        ['Statuses'],
        ...(result.statuses || []).map(s => ['', s]),
      ];

      const csv = rows.map(row => row.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="whois-${result.domain || 'report'}.csv"`);
      return res.send(csv);
    }

    // Plain text
    const text = [
      `WHOIS REPORT`,
      `============`,
      `Domain: ${result.domain || ''}`,
      ``,
      `REGISTRAR`,
      `---------`,
      `Name: ${result.registrar?.name || ''}`,
      `URL: ${result.registrar?.url || ''}`,
      ``,
      `REGISTRANT`,
      `----------`,
      `Name: ${result.registrant?.name || ''}`,
      `Organization: ${result.registrant?.organization || ''}`,
      `Country: ${result.registrant?.country || ''}`,
      ``,
      `DATES`,
      `-----`,
      `Created: ${result.dates?.created || ''}`,
      `Updated: ${result.dates?.updated || ''}`,
      `Expires: ${result.dates?.expires || ''}`,
      ``,
      `NAME SERVERS`,
      `------------`,
      ...(result.nameservers || []).map(ns => ns),
      ``,
      `RAW WHOIS`,
      `---------`,
      result.raw || '',
    ].join('\n');

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="whois-${result.domain || 'report'}.txt"`);
    return res.send(text);
  } catch (error) {
    console.error('WHOIS export error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export results'
    });
  }
});


export default router;