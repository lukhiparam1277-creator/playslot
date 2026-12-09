// Verified Unsplash images mapped strictly per sport category
export const SPORT_IMAGES = {
  'Cricket': 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80',
  'Box Cricket': 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80',
  'Football': 'https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=1200&q=80',
  'Badminton': 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=80',
  'Basketball': 'https://images.unsplash.com/photo-1519861531473-9200262188bf?auto=format&fit=crop&w=1200&q=80',
  'Tennis': 'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=1200&q=80',
  'Volleyball': 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=1200&q=80',
  'Pickleball': 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=80'
};

export const SPORT_GALLERY_IMAGES = {
  'Cricket': [
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=800&q=80'
  ],
  'Box Cricket': [
    'https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=800&q=80'
  ],
  'Football': [
    'https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=80'
  ],
  'Badminton': [
    'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=80'
  ],
  'Basketball': [
    'https://images.unsplash.com/photo-1519861531473-9200262188bf?auto=format&fit=crop&w=1200&q=80'
  ],
  'Tennis': [
    'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=1200&q=80'
  ],
  'Volleyball': [
    'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=1200&q=80'
  ],
  'Pickleball': [
    'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=80'
  ]
};

const BROKEN_IMAGE_TOKENS = ['photo-1521537634581-0ddea2efe258'];

export const getSportFallbackImage = (sportName = 'Box Cricket') => {
  if (!sportName) return SPORT_IMAGES['Box Cricket'];
  const normalized = Object.keys(SPORT_IMAGES).find(
    (k) => k.toLowerCase() === String(sportName).trim().toLowerCase()
  );
  return SPORT_IMAGES[normalized] || SPORT_IMAGES['Box Cricket'];
};

export const getSportImage = (sportName, currentUrl) => {
  if (!currentUrl || typeof currentUrl !== 'string') {
    return getSportFallbackImage(sportName);
  }
  const hasBrokenToken = BROKEN_IMAGE_TOKENS.some((tok) => currentUrl.includes(tok));
  if (hasBrokenToken) {
    return getSportFallbackImage(sportName);
  }
  return currentUrl;
};

export const sanitizeTurfCategoryAndImages = (turf) => {
  if (!turf) return turf;
  const primarySport = turf.sport || (Array.isArray(turf.sportsAvailable) ? turf.sportsAvailable[0] : 'Box Cricket');

  // Keep turf category-wise (prevent Box Cricket from leaking Football turfs or vice-versa)
  const cleanSportsList = [primarySport];

  let cleanImages = Array.isArray(turf.images) && turf.images.length > 0
    ? turf.images
        .filter((img) => {
          if (!img || typeof img !== 'string') return false;
          // Remove cross-sport football photo from Box Cricket seed turf
          if (primarySport === 'Box Cricket' && img.includes('photo-1574629810360-7efbbe195018')) {
            return false;
          }
          return true;
        })
        .map((img) => getSportImage(primarySport, img))
    : [...(SPORT_GALLERY_IMAGES[primarySport] || [getSportFallbackImage(primarySport)])];

  if (cleanImages.length === 0) {
    cleanImages = [...(SPORT_GALLERY_IMAGES[primarySport] || [getSportFallbackImage(primarySport)])];
  }

  return {
    ...turf,
    sport: primarySport,
    sports: cleanSportsList,
    sportsAvailable: cleanSportsList,
    images: cleanImages,
    image: cleanImages[0]
  };
};
