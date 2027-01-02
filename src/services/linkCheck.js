import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { prisma } from '../config/db.js';

// The server must not be made to call addresses inside its own network
const internal = new net.BlockList();
for (const [ip, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) internal.addSubnet(ip, bits);
// Only ordinary public IPv6 addresses are allowed
const publicV6 = new net.BlockList();
publicV6.addSubnet('2000::', 3, 'ipv6');

export const isPublic = (ip) => (net.isIPv6(ip) ? publicV6.check(ip, 'ipv6') : net.isIPv4(ip) && !internal.check(ip));
const blocked = () => Object.assign(new Error('Address is not public'), { code: 'EBLOCKED' });

// Checked at connection time, so the name cannot change between check and use
function publicLookup(host, options, done) {
  dns.lookup(host, { ...options, all: true }, (err, list) => {
    if (err) return done(err);
    if (!list.every((a) => isPublic(a.address))) return done(blocked());
    return options.all ? done(null, list) : done(null, list[0].address, list[0].family);
  });
}

function send(url) {
  return new Promise((resolve, reject) => {
    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (net.isIP(host) && !isPublic(host)) return reject(blocked());
    const lib = url.protocol === 'https:' ? https : http;
    const req = lib.get(url, { lookup: publicLookup, signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'OutfitRailLinkCheck/1.0' } }, (res) => {
      resolve({ status: res.statusCode, location: res.headers.location });
      res.destroy(); // the page itself is not needed
    });
    req.on('error', reject);
  });
}

// ok, broken, or unknown (stores often refuse automated visits, which is not proof of a broken link)
export async function checkLink(address, request = send) {
  try {
    let url = new URL(address);
    for (let hop = 0; hop < 6; hop++) {
      if (!['http:', 'https:'].includes(url.protocol)) return { linkStatus: 'broken', linkHttpStatus: null };
      const { status, location } = await request(url);
      if (status >= 300 && status < 400 && location) {
        url = new URL(location, url);
        continue;
      }
      const linkStatus = status >= 200 && status < 300 ? 'ok' : status === 404 || status === 410 ? 'broken' : 'unknown';
      return { linkStatus, linkHttpStatus: status };
    }
    return { linkStatus: 'broken', linkHttpStatus: null }; // redirect loop
  } catch (err) {
    return { linkStatus: ['ENOTFOUND', 'EBLOCKED'].includes(err.code) ? 'broken' : 'unknown', linkHttpStatus: null };
  }
}

// An object, so that tests can replace check()
export const linkChecker = { check: checkLink };

// Checks the offers that have waited longest
export async function checkOffers(limit = 20) {
  const offers = await prisma.offer.findMany({
    orderBy: [{ linkCheckedAt: { sort: 'asc', nulls: 'first' } }, { id: 'asc' }],
    take: limit,
    select: { id: true, affiliateUrl: true, updatedAt: true },
  });
  const totals = { checked: 0, ok: 0, broken: 0, unknown: 0 };
  for (let i = 0; i < offers.length; i += 5) {
    await Promise.all(offers.slice(i, i + 5).map(async ({ id, affiliateUrl, updatedAt }) => {
      const result = await linkChecker.check(affiliateUrl);
      // updatedAt is shown as the price date, so a link check must not move it.
      // Matching on the URL skips offers that were edited during the check.
      await prisma.offer.updateMany({ where: { id, affiliateUrl }, data: { ...result, linkCheckedAt: new Date(), updatedAt } });
      totals.checked += 1;
      totals[result.linkStatus] += 1;
    }));
  }
  return totals;
}
