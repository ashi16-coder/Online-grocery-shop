import freshApples from '../assets/products/01.jpg';
import bananas from '../assets/products/02.jpg';
import freshOranges from '../assets/products/03.jpg';
import tomatoes from '../assets/products/04.jpg';
import potatoes from '../assets/products/05.jpg';
import freshSpinach from '../assets/products/06.jpg';
import freshMilk from '../assets/products/07.jpg';
import greekYogurt from '../assets/products/08.jpg';
import butter from '../assets/products/09.jpg';
import wholeWheatBread from '../assets/products/10.jpg';
import brownBread from '../assets/products/11.jpg';
import basmatiRice from '../assets/products/12.jpg';
import wheatFlour from '../assets/products/13.jpg';
import healthyMix from '../assets/products/14.jpg';
import potatoChips from '../assets/products/15.jpg';
import orangeJuice from '../assets/products/16.jpg';
import greenTea from '../assets/products/17.jpg';
import dishWashLiquid from '../assets/products/18.jpg';
import handWash from '../assets/products/19.jpg';
import produceHero from '../assets/products/produce-hero.jpg';

const fallbackSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
    <defs>
      <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#edf7f0"/>
        <stop offset="1" stop-color="#d5ead9"/>
      </linearGradient>
    </defs>
    <rect width="640" height="480" fill="url(#bg)"/>
    <circle cx="320" cy="220" r="95" fill="#ffffff" opacity=".8"/>
    <path d="M321 296c-46-35-64-73-48-105 18-34 60-36 78-2 17 33-1 72-30 107Z" fill="#398a58"/>
    <path d="M319 288c-3-37-15-64-43-91" fill="none" stroke="#1b633b" stroke-linecap="round" stroke-width="8"/>
    <text x="320" y="376" fill="#24583a" font-family="Arial,sans-serif" font-size="30" font-weight="700" text-anchor="middle">FreshMart</text>
  </svg>`;

export const productImageFallback = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(fallbackSvg)}`;
export const produceHeroImage = produceHero;

const categoryVisuals = [
  { match: ['fruit'], image: freshApples, tagline: 'Crisp & seasonal' },
  { match: ['vegetable'], image: produceHero, tagline: 'Farm-fresh greens' },
  { match: ['dairy'], image: greekYogurt, tagline: 'Milk, yogurt & butter' },
  { match: ['bakery', 'bread'], image: wholeWheatBread, tagline: 'Freshly baked loaves' },
  { match: ['rice', 'grain', 'staple'], image: basmatiRice, tagline: 'Everyday pantry staples' },
  { match: ['snack'], image: healthyMix, tagline: 'Nuts, chips & bites' },
  { match: ['beverage', 'drink', 'juice', 'tea'], image: orangeJuice, tagline: 'Juices, tea & coffee' },
  { match: ['household', 'clean'], image: dishWashLiquid, tagline: 'Sparkling home care' },
  { match: ['personal', 'care', 'hygiene'], image: handWash, tagline: 'Gentle daily care' }
];

export function getCategoryVisual(categoryName, description) {
  const normalized = String(categoryName || '').toLowerCase();
  const matched = categoryVisuals.find(entry => entry.match.some(keyword => normalized.includes(keyword)));
  return {
    image: matched ? matched.image : produceHero,
    tagline: matched ? matched.tagline : (description || 'Fresh store picks')
  };
}

const productImages = new Map([
  ['photo-1560806887-1e4cd0b6cbd6', freshApples],
  ['photo-1571771894821-ce9b6c11b08e', bananas],
  ['photo-1547514701-42782101795e', freshOranges],
  ['photo-1546094096-0df4bcaaa812', tomatoes],
  ['photo-1518977676601-b53f82aba655', potatoes],
  ['photo-1576045057995-568f588f82fb', freshSpinach],
  ['photo-1563636619-e9143da7973b', freshMilk],
  ['photo-1488477181946-6428a0291777', greekYogurt],
  ['photo-1589985270826-4b7bb135bc9d', butter],
  ['photo-1509440159596-0249088772ff', wholeWheatBread],
  ['photo-1549931319-a545dcf3bc73', brownBread],
  ['photo-1586201375761-83865001e31c', basmatiRice],
  ['photo-1574323347407-f5e1ad6d020b', wheatFlour],
  ['photo-1599599810769-bcde5a160d32', healthyMix],
  ['photo-1566478989037-eec170784d0b', potatoChips],
  ['photo-1600271886742-f049cd451bba', orangeJuice],
  ['photo-1556679343-c7306c1976bc', greenTea],
  ['photo-1583947215259-38e31be8751f', dishWashLiquid],
  ['photo-1585238342028-4bbc663cb7a5', handWash]
]);

function getApiOrigin() {
  const apiUrl = process.env.REACT_APP_API_URL;
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    try {
      return new URL(apiUrl).origin;
    } catch {
      return window.location.origin;
    }
  }
  return window.location.origin;
}

export function getProductImage(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return productImageFallback;
  try {
    const apiOrigin = getApiOrigin();
    const url = new URL(imageUrl, apiOrigin);
    if (url.origin === window.location.origin || url.origin === apiOrigin) return url.href;
    if (url.protocol === 'https:' && url.hostname === 'images.unsplash.com') {
      return productImages.get(url.pathname.slice(1)) || productImageFallback;
    }
  } catch {
    return productImageFallback;
  }
  return productImageFallback;
}
