#!/usr/bin/env node
/**
 * Switch all .env files from Stripe TEST mode to LIVE mode
 * Replaces: secret key, publishable key, webhook secret, account ID, mode, and all price/product IDs
 */

import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

// ═══════════════════════════════════════════════════
// LIVE KEYS
// ═══════════════════════════════════════════════════
const LIVE = {
  STRIPE_SECRET_KEY: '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',
  STRIPE_PUBLISHABLE_KEY: 'pk_live_51SVDG5K6YOgfIF22tCN4hs55WQC9vWAfnqndpwu8Eb3qUNMbNFp8ViDfBG46mBc75qBKcQ9yC4TnongrX51TVyRS00YGKQjUek',
  STRIPE_WEBHOOK_SECRET: 'whsec_vSCfGtOcIwFNwYH1O47RuSvaLux1ZcgW',
  STRIPE_ACCOUNT_ID: 'acct_1SVDG5K6YOgfIF22',
  STRIPE_MODE: 'live',
};

// ═══════════════════════════════════════════════════
// LIVE PRICE IDs (from create-stripe-products.mjs output)
// ═══════════════════════════════════════════════════
const LIVE_PRICES = {
  // Comedy King
  'STRIPE_PRODUCT_COMEDY-KING_DAILY': 'prod_UHe7BnHQhwvfYY',
  'STRIPE_PRICE_COMEDY-KING_DAILY': 'price_1TJ4p6K6YOgfIF22yaWQKI8n',
  'STRIPE_PRODUCT_COMEDY-KING_WEEKLY': 'prod_UHe7BnHQhwvfYY',
  'STRIPE_PRICE_COMEDY-KING_WEEKLY': 'price_1TJ4p7K6YOgfIF22Mewu5B8k',
  'STRIPE_PRODUCT_COMEDY-KING_MONTHLY': 'prod_UHe7BnHQhwvfYY',
  'STRIPE_PRICE_COMEDY-KING_MONTHLY': 'price_1TJ4p7K6YOgfIF228hbMt4fr',
  'STRIPE_PRODUCT_COMEDY-KING_YEARLY': 'prod_UHe7BnHQhwvfYY',
  'STRIPE_PRICE_COMEDY-KING_YEARLY': 'price_1TJ4p8K6YOgfIF22U3pdsppU',
  // Drama Queen
  'STRIPE_PRODUCT_DRAMA-QUEEN_DAILY': 'prod_UHe7VaWmyHpkWM',
  'STRIPE_PRICE_DRAMA-QUEEN_DAILY': 'price_1TJ4p8K6YOgfIF22lDCo3gSl',
  'STRIPE_PRODUCT_DRAMA-QUEEN_WEEKLY': 'prod_UHe7VaWmyHpkWM',
  'STRIPE_PRICE_DRAMA-QUEEN_WEEKLY': 'price_1TJ4p9K6YOgfIF22q4JS0j5D',
  'STRIPE_PRODUCT_DRAMA-QUEEN_MONTHLY': 'prod_UHe7VaWmyHpkWM',
  'STRIPE_PRICE_DRAMA-QUEEN_MONTHLY': 'price_1TJ4p9K6YOgfIF22hQSuGjRx',
  'STRIPE_PRODUCT_DRAMA-QUEEN_YEARLY': 'prod_UHe7VaWmyHpkWM',
  'STRIPE_PRICE_DRAMA-QUEEN_YEARLY': 'price_1TJ4p9K6YOgfIF22DRCS9N6J',
  // Lazy Pawn
  'STRIPE_PRODUCT_LAZY-PAWN_DAILY': 'prod_UHe7Fz5ZqZ8GmK',
  'STRIPE_PRICE_LAZY-PAWN_DAILY': 'price_1TJ4pAK6YOgfIF22yg1GaYwr',
  'STRIPE_PRODUCT_LAZY-PAWN_WEEKLY': 'prod_UHe7Fz5ZqZ8GmK',
  'STRIPE_PRICE_LAZY-PAWN_WEEKLY': 'price_1TJ4pAK6YOgfIF22pDlaWmmH',
  'STRIPE_PRODUCT_LAZY-PAWN_MONTHLY': 'prod_UHe7Fz5ZqZ8GmK',
  'STRIPE_PRICE_LAZY-PAWN_MONTHLY': 'price_1TJ4pBK6YOgfIF22IehVSdab',
  'STRIPE_PRODUCT_LAZY-PAWN_YEARLY': 'prod_UHe7Fz5ZqZ8GmK',
  'STRIPE_PRICE_LAZY-PAWN_YEARLY': 'price_1TJ4pBK6YOgfIF22STrhnHrq',
  // Rook Jokey
  'STRIPE_PRODUCT_ROOK-JOKEY_DAILY': 'prod_UHe7c6bUPVoNU9',
  'STRIPE_PRICE_ROOK-JOKEY_DAILY': 'price_1TJ4pCK6YOgfIF22cQU8ynq9',
  'STRIPE_PRODUCT_ROOK-JOKEY_WEEKLY': 'prod_UHe7c6bUPVoNU9',
  'STRIPE_PRICE_ROOK-JOKEY_WEEKLY': 'price_1TJ4pCK6YOgfIF22FWgOpnIS',
  'STRIPE_PRODUCT_ROOK-JOKEY_MONTHLY': 'prod_UHe7c6bUPVoNU9',
  'STRIPE_PRICE_ROOK-JOKEY_MONTHLY': 'price_1TJ4pDK6YOgfIF22qAzBrOhG',
  'STRIPE_PRODUCT_ROOK-JOKEY_YEARLY': 'prod_UHe7c6bUPVoNU9',
  'STRIPE_PRICE_ROOK-JOKEY_YEARLY': 'price_1TJ4pDK6YOgfIF22PqXZFTAk',
  // Emma Emotional
  'STRIPE_PRODUCT_EMMA-EMOTIONAL_DAILY': 'prod_UHe75hb4mKAMZD',
  'STRIPE_PRICE_EMMA-EMOTIONAL_DAILY': 'price_1TJ4pEK6YOgfIF22emEZ2ze6',
  'STRIPE_PRODUCT_EMMA-EMOTIONAL_WEEKLY': 'prod_UHe75hb4mKAMZD',
  'STRIPE_PRICE_EMMA-EMOTIONAL_WEEKLY': 'price_1TJ4pEK6YOgfIF220KXSj3bJ',
  'STRIPE_PRODUCT_EMMA-EMOTIONAL_MONTHLY': 'prod_UHe75hb4mKAMZD',
  'STRIPE_PRICE_EMMA-EMOTIONAL_MONTHLY': 'price_1TJ4pFK6YOgfIF22ynG4oMCU',
  'STRIPE_PRODUCT_EMMA-EMOTIONAL_YEARLY': 'prod_UHe75hb4mKAMZD',
  'STRIPE_PRICE_EMMA-EMOTIONAL_YEARLY': 'price_1TJ4pFK6YOgfIF22dHOWnto6',
  // Julie Girlfriend
  'STRIPE_PRODUCT_JULIE-GIRLFRIEND_DAILY': 'prod_UHe72jFn3A8CW6',
  'STRIPE_PRICE_JULIE-GIRLFRIEND_DAILY': 'price_1TJ4pGK6YOgfIF22mvC3Ysu0',
  'STRIPE_PRODUCT_JULIE-GIRLFRIEND_WEEKLY': 'prod_UHe72jFn3A8CW6',
  'STRIPE_PRICE_JULIE-GIRLFRIEND_WEEKLY': 'price_1TJ4pGK6YOgfIF22I8DV3tdQ',
  'STRIPE_PRODUCT_JULIE-GIRLFRIEND_MONTHLY': 'prod_UHe72jFn3A8CW6',
  'STRIPE_PRICE_JULIE-GIRLFRIEND_MONTHLY': 'price_1TJ4pHK6YOgfIF22eTXb54AK',
  'STRIPE_PRODUCT_JULIE-GIRLFRIEND_YEARLY': 'prod_UHe72jFn3A8CW6',
  'STRIPE_PRICE_JULIE-GIRLFRIEND_YEARLY': 'price_1TJ4pHK6YOgfIF22O5MYWgpm',
  // Mrs Boss
  'STRIPE_PRODUCT_MRS-BOSS_DAILY': 'prod_UHe7gfOQhwBaeV',
  'STRIPE_PRICE_MRS-BOSS_DAILY': 'price_1TJ4pIK6YOgfIF22A6Zy4HCQ',
  'STRIPE_PRODUCT_MRS-BOSS_WEEKLY': 'prod_UHe7gfOQhwBaeV',
  'STRIPE_PRICE_MRS-BOSS_WEEKLY': 'price_1TJ4pIK6YOgfIF22yG9OVnnp',
  'STRIPE_PRODUCT_MRS-BOSS_MONTHLY': 'prod_UHe7gfOQhwBaeV',
  'STRIPE_PRICE_MRS-BOSS_MONTHLY': 'price_1TJ4pJK6YOgfIF22HCwYaI2B',
  'STRIPE_PRODUCT_MRS-BOSS_YEARLY': 'prod_UHe7gfOQhwBaeV',
  'STRIPE_PRICE_MRS-BOSS_YEARLY': 'price_1TJ4pJK6YOgfIF22stao9C4D',
  // Knight Logic
  'STRIPE_PRODUCT_KNIGHT-LOGIC_DAILY': 'prod_UHe7LIw1JeLSAe',
  'STRIPE_PRICE_KNIGHT-LOGIC_DAILY': 'price_1TJ4pKK6YOgfIF22JAm3QGBC',
  'STRIPE_PRODUCT_KNIGHT-LOGIC_WEEKLY': 'prod_UHe7LIw1JeLSAe',
  'STRIPE_PRICE_KNIGHT-LOGIC_WEEKLY': 'price_1TJ4pKK6YOgfIF22dWG63FDh',
  'STRIPE_PRODUCT_KNIGHT-LOGIC_MONTHLY': 'prod_UHe7LIw1JeLSAe',
  'STRIPE_PRICE_KNIGHT-LOGIC_MONTHLY': 'price_1TJ4pKK6YOgfIF22JtqSEtI8',
  'STRIPE_PRODUCT_KNIGHT-LOGIC_YEARLY': 'prod_UHe7LIw1JeLSAe',
  'STRIPE_PRICE_KNIGHT-LOGIC_YEARLY': 'price_1TJ4pLK6YOgfIF222KTiJkFW',
  // Tech Wizard
  'STRIPE_PRODUCT_TECH-WIZARD_DAILY': 'prod_UHe7sTnpP9ggHw',
  'STRIPE_PRICE_TECH-WIZARD_DAILY': 'price_1TJ4pLK6YOgfIF22HGHKwsMN',
  'STRIPE_PRODUCT_TECH-WIZARD_WEEKLY': 'prod_UHe7sTnpP9ggHw',
  'STRIPE_PRICE_TECH-WIZARD_WEEKLY': 'price_1TJ4pMK6YOgfIF22ch1AZkG2',
  'STRIPE_PRODUCT_TECH-WIZARD_MONTHLY': 'prod_UHe7sTnpP9ggHw',
  'STRIPE_PRICE_TECH-WIZARD_MONTHLY': 'price_1TJ4pMK6YOgfIF22DFMg2xIL',
  'STRIPE_PRODUCT_TECH-WIZARD_YEARLY': 'prod_UHe7sTnpP9ggHw',
  'STRIPE_PRICE_TECH-WIZARD_YEARLY': 'price_1TJ4pMK6YOgfIF223BREX4Z6',
  // Chef Biew
  'STRIPE_PRODUCT_CHEF-BIEW_DAILY': 'prod_UHe7JpZLgfe1o3',
  'STRIPE_PRICE_CHEF-BIEW_DAILY': 'price_1TJ4pNK6YOgfIF22nfwAQZHD',
  'STRIPE_PRODUCT_CHEF-BIEW_WEEKLY': 'prod_UHe7JpZLgfe1o3',
  'STRIPE_PRICE_CHEF-BIEW_WEEKLY': 'price_1TJ4pOK6YOgfIF22gxiRSj5L',
  'STRIPE_PRODUCT_CHEF-BIEW_MONTHLY': 'prod_UHe7JpZLgfe1o3',
  'STRIPE_PRICE_CHEF-BIEW_MONTHLY': 'price_1TJ4pOK6YOgfIF22e6js2fpr',
  'STRIPE_PRODUCT_CHEF-BIEW_YEARLY': 'prod_UHe7JpZLgfe1o3',
  'STRIPE_PRICE_CHEF-BIEW_YEARLY': 'price_1TJ4pOK6YOgfIF22G4pXCkXS',
  // Fitness Guru
  'STRIPE_PRODUCT_FITNESS-GURU_DAILY': 'prod_UHe7taEQX7K4a8',
  'STRIPE_PRICE_FITNESS-GURU_DAILY': 'price_1TJ4pPK6YOgfIF22RqmD0M8D',
  'STRIPE_PRODUCT_FITNESS-GURU_WEEKLY': 'prod_UHe7taEQX7K4a8',
  'STRIPE_PRICE_FITNESS-GURU_WEEKLY': 'price_1TJ4pPK6YOgfIF22FvcMJ14z',
  'STRIPE_PRODUCT_FITNESS-GURU_MONTHLY': 'prod_UHe7taEQX7K4a8',
  'STRIPE_PRICE_FITNESS-GURU_MONTHLY': 'price_1TJ4pQK6YOgfIF220rX97qpx',
  'STRIPE_PRODUCT_FITNESS-GURU_YEARLY': 'prod_UHe7taEQX7K4a8',
  'STRIPE_PRICE_FITNESS-GURU_YEARLY': 'price_1TJ4pQK6YOgfIF22qSVm2RoF',
  // Travel Buddy
  'STRIPE_PRODUCT_TRAVEL-BUDDY_DAILY': 'prod_UHe7U8Fn4QMNPQ',
  'STRIPE_PRICE_TRAVEL-BUDDY_DAILY': 'price_1TJ4pRK6YOgfIF22Fm69MSsA',
  'STRIPE_PRODUCT_TRAVEL-BUDDY_WEEKLY': 'prod_UHe7U8Fn4QMNPQ',
  'STRIPE_PRICE_TRAVEL-BUDDY_WEEKLY': 'price_1TJ4pSK6YOgfIF22caDvgCq3',
  'STRIPE_PRODUCT_TRAVEL-BUDDY_MONTHLY': 'prod_UHe7U8Fn4QMNPQ',
  'STRIPE_PRICE_TRAVEL-BUDDY_MONTHLY': 'price_1TJ4pSK6YOgfIF22kqmVW9E1',
  'STRIPE_PRODUCT_TRAVEL-BUDDY_YEARLY': 'prod_UHe7U8Fn4QMNPQ',
  'STRIPE_PRICE_TRAVEL-BUDDY_YEARLY': 'price_1TJ4pSK6YOgfIF22sVMuobRG',
  // Einstein
  'STRIPE_PRODUCT_EINSTEIN_DAILY': 'prod_UHe7z2xEQTLZhV',
  'STRIPE_PRICE_EINSTEIN_DAILY': 'price_1TJ4pTK6YOgfIF22WtNIILq3',
  'STRIPE_PRODUCT_EINSTEIN_WEEKLY': 'prod_UHe7z2xEQTLZhV',
  'STRIPE_PRICE_EINSTEIN_WEEKLY': 'price_1TJ4pTK6YOgfIF22ULFT1Xtx',
  'STRIPE_PRODUCT_EINSTEIN_MONTHLY': 'prod_UHe7z2xEQTLZhV',
  'STRIPE_PRICE_EINSTEIN_MONTHLY': 'price_1TJ4pUK6YOgfIF22Pd4wjvou',
  'STRIPE_PRODUCT_EINSTEIN_YEARLY': 'prod_UHe7z2xEQTLZhV',
  'STRIPE_PRICE_EINSTEIN_YEARLY': 'price_1TJ4pUK6YOgfIF22bSSmCKNA',
  // Chess Player
  'STRIPE_PRODUCT_CHESS-PLAYER_DAILY': 'prod_UHe7ejnQXDzAaK',
  'STRIPE_PRICE_CHESS-PLAYER_DAILY': 'price_1TJ4pVK6YOgfIF22C5ejqhI8',
  'STRIPE_PRODUCT_CHESS-PLAYER_WEEKLY': 'prod_UHe7ejnQXDzAaK',
  'STRIPE_PRICE_CHESS-PLAYER_WEEKLY': 'price_1TJ4pVK6YOgfIF22Pvbe9Ntt',
  'STRIPE_PRODUCT_CHESS-PLAYER_MONTHLY': 'prod_UHe7ejnQXDzAaK',
  'STRIPE_PRICE_CHESS-PLAYER_MONTHLY': 'price_1TJ4pVK6YOgfIF22g8Uw8NL9',
  'STRIPE_PRODUCT_CHESS-PLAYER_YEARLY': 'prod_UHe7ejnQXDzAaK',
  'STRIPE_PRICE_CHESS-PLAYER_YEARLY': 'price_1TJ4pWK6YOgfIF22uSX8Uoi5',
  // Professor Astrology
  'STRIPE_PRODUCT_PROFESSOR-ASTROLOGY_DAILY': 'prod_UHe7LEZE00S7MF',
  'STRIPE_PRICE_PROFESSOR-ASTROLOGY_DAILY': 'price_1TJ4pWK6YOgfIF22efOK0zdK',
  'STRIPE_PRODUCT_PROFESSOR-ASTROLOGY_WEEKLY': 'prod_UHe7LEZE00S7MF',
  'STRIPE_PRICE_PROFESSOR-ASTROLOGY_WEEKLY': 'price_1TJ4pXK6YOgfIF221m14rqXE',
  'STRIPE_PRODUCT_PROFESSOR-ASTROLOGY_MONTHLY': 'prod_UHe7LEZE00S7MF',
  'STRIPE_PRICE_PROFESSOR-ASTROLOGY_MONTHLY': 'price_1TJ4pXK6YOgfIF22m4r1u3qP',
  'STRIPE_PRODUCT_PROFESSOR-ASTROLOGY_YEARLY': 'prod_UHe7LEZE00S7MF',
  'STRIPE_PRICE_PROFESSOR-ASTROLOGY_YEARLY': 'price_1TJ4pYK6YOgfIF22QG9rMftk',
  // Nid Gaming
  'STRIPE_PRODUCT_NID-GAMING_DAILY': 'prod_UHe7zwhjSe23Qv',
  'STRIPE_PRICE_NID-GAMING_DAILY': 'price_1TJ4pZK6YOgfIF229kXmWa7H',
  'STRIPE_PRODUCT_NID-GAMING_WEEKLY': 'prod_UHe7zwhjSe23Qv',
  'STRIPE_PRICE_NID-GAMING_WEEKLY': 'price_1TJ4pZK6YOgfIF22jxtOYiGp',
  'STRIPE_PRODUCT_NID-GAMING_MONTHLY': 'prod_UHe7zwhjSe23Qv',
  'STRIPE_PRICE_NID-GAMING_MONTHLY': 'price_1TJ4pZK6YOgfIF228Ym5Y5I8',
  'STRIPE_PRODUCT_NID-GAMING_YEARLY': 'prod_UHe7zwhjSe23Qv',
  'STRIPE_PRICE_NID-GAMING_YEARLY': 'price_1TJ4paK6YOgfIF22euJu0MCe',
  // Ben Sega
  'STRIPE_PRODUCT_BEN-SEGA_DAILY': 'prod_UHe7J329UbORge',
  'STRIPE_PRICE_BEN-SEGA_DAILY': 'price_1TJ4pbK6YOgfIF228gaGmQbu',
  'STRIPE_PRODUCT_BEN-SEGA_WEEKLY': 'prod_UHe7J329UbORge',
  'STRIPE_PRICE_BEN-SEGA_WEEKLY': 'price_1TJ4pbK6YOgfIF22AsQB7mjJ',
  'STRIPE_PRODUCT_BEN-SEGA_MONTHLY': 'prod_UHe7J329UbORge',
  'STRIPE_PRICE_BEN-SEGA_MONTHLY': 'price_1TJ4pbK6YOgfIF22C56sekuk',
  'STRIPE_PRODUCT_BEN-SEGA_YEARLY': 'prod_UHe7J329UbORge',
  'STRIPE_PRICE_BEN-SEGA_YEARLY': 'price_1TJ4pcK6YOgfIF22jH4SPIS2',
  // Bishop Burger
  'STRIPE_PRODUCT_BISHOP-BURGER_DAILY': 'prod_UHe7OcXNGnoea5',
  'STRIPE_PRICE_BISHOP-BURGER_DAILY': 'price_1TJ4pcK6YOgfIF22wDu3HiII',
  'STRIPE_PRODUCT_BISHOP-BURGER_WEEKLY': 'prod_UHe7OcXNGnoea5',
  'STRIPE_PRICE_BISHOP-BURGER_WEEKLY': 'price_1TJ4pdK6YOgfIF22fLZ6kmVB',
  'STRIPE_PRODUCT_BISHOP-BURGER_MONTHLY': 'prod_UHe7OcXNGnoea5',
  'STRIPE_PRICE_BISHOP-BURGER_MONTHLY': 'price_1TJ4pdK6YOgfIF22HgfrtOmD',
  'STRIPE_PRODUCT_BISHOP-BURGER_YEARLY': 'prod_UHe7OcXNGnoea5',
  'STRIPE_PRICE_BISHOP-BURGER_YEARLY': 'price_1TJ4peK6YOgfIF22LmbjXzFX',
  // GenCraft Pro (both key formats)
  'STRIPE_PRODUCT_GENCRAFT-PRO_WEEKLY': 'prod_UHe709yxWMimsb',
  'STRIPE_PRICE_GENCRAFT-PRO_WEEKLY': 'price_1TJ4peK6YOgfIF22sIREg2NJ',
  'STRIPE_PRODUCT_GENCRAFT_PRO': 'prod_UHe709yxWMimsb',
  'STRIPE_PRICE_GENCRAFT_PRO_WEEKLY': 'price_1TJ4peK6YOgfIF22sIREg2NJ',
  'STRIPE_PRODUCT_GENCRAFT-PRO_MONTHLY': 'prod_UHe709yxWMimsb',
  'STRIPE_PRICE_GENCRAFT-PRO_MONTHLY': 'price_1TJ4pfK6YOgfIF22vTK29D0w',
  'STRIPE_PRICE_GENCRAFT_PRO_MONTHLY': 'price_1TJ4pfK6YOgfIF22vTK29D0w',
  'STRIPE_PRODUCT_GENCRAFT-PRO_YEARLY': 'prod_UHe709yxWMimsb',
  'STRIPE_PRICE_GENCRAFT-PRO_YEARLY': 'price_1TJ4pfK6YOgfIF22YcYjcQMM',
  'STRIPE_PRICE_GENCRAFT_PRO_YEARLY': 'price_1TJ4pfK6YOgfIF22YcYjcQMM',
  // Canvas Build
  'STRIPE_PRODUCT_CANVAS-BUILD_WEEKLY': 'prod_UHe8Ki7U3vVPZD',
  'STRIPE_PRICE_CANVAS-BUILD_WEEKLY': 'price_1TJ4q7K6YOgfIF22ho8jEv7F',
  'STRIPE_PRODUCT_CANVAS-BUILD_MONTHLY': 'prod_UHe8Ki7U3vVPZD',
  'STRIPE_PRICE_CANVAS-BUILD_MONTHLY': 'price_1TJ4q7K6YOgfIF22LjcVb8lS',
  'STRIPE_PRODUCT_CANVAS-BUILD_YEARLY': 'prod_UHe8Ki7U3vVPZD',
  'STRIPE_PRICE_CANVAS-BUILD_YEARLY': 'price_1TJ4q8K6YOgfIF22uSWSUwx9',
};

// ═══════════════════════════════════════════════════
// Files to update
// ═══════════════════════════════════════════════════
const ENV_FILES = [
  'backend/universal-chat-backend/.env',
  'backend/ai-studio-demo-backend/.env',
  'backend/canvas-studio-backend/.env',
  'backend/canvas-backend/.env',
  'frontend/.env',
];

function updateEnvFile(filePath) {
  const fullPath = path.join(ROOT, filePath);
  let content;
  try {
    content = readFileSync(fullPath, 'utf8');
  } catch (e) {
    console.log(`  ⚠️  File not found: ${filePath}`);
    return;
  }

  const original = content;
  const lines = content.split('\n');
  const newLines = [];
  const replaced = new Set();

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      newLines.push(line);
      continue;
    }

    const eqIdx = trimmed.indexOf('=');
    if (eqIdx < 0) {
      newLines.push(line);
      continue;
    }

    const key = trimmed.slice(0, eqIdx).trim();

    // Replace core Stripe keys
    if (key in LIVE && LIVE[key]) {
      newLines.push(`${key}=${LIVE[key]}`);
      replaced.add(key);
      continue;
    }

    // Replace product/price IDs
    if (key in LIVE_PRICES) {
      newLines.push(`${key}=${LIVE_PRICES[key]}`);
      replaced.add(key);
      continue;
    }

    // Keep everything else
    newLines.push(line);
  }

  const newContent = newLines.join('\n');

  if (newContent !== original) {
    writeFileSync(fullPath, newContent, 'utf8');
    console.log(`  ✅ Updated ${filePath} (${replaced.size} keys replaced)`);
    for (const k of replaced) {
      if (k.startsWith('STRIPE_SECRET') || k.startsWith('STRIPE_PUBLISH') || k === 'STRIPE_MODE' || k === 'STRIPE_WEBHOOK_SECRET' || k === 'STRIPE_ACCOUNT_ID') {
        console.log(`     ${k}=${k.includes('SECRET') || k.includes('KEY') ? '***' : LIVE[k] || LIVE_PRICES[k]}`);
      }
    }
  } else {
    console.log(`  ⏭️  No changes needed: ${filePath}`);
  }
}

// ═══════════════════════════════════════════════════
// Execute
// ═══════════════════════════════════════════════════
console.log('\n🔄 Switching all .env files from TEST → LIVE\n');

for (const f of ENV_FILES) {
  console.log(`\n📄 ${f}`);
  updateEnvFile(f);
}

console.log('\n✅ All .env files updated to LIVE mode!');
console.log('⚠️  Remember to deploy these to the production server.\n');
