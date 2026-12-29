import test from 'node:test';
import assert from 'node:assert/strict';
import { MENU_ITEMS } from '../data/rosaContent';
import {
  computeChapterNodeOpacity,
  computeChapterScrollProgress,
  computeDirectionalScrollMotion,
  computeParallaxOffset,
  computeReleaseScrollDuration,
  computeScrollState,
  computeSectionScrollProgress,
  computeSmoothScrollDuration,
  easeInOutCubic,
  easeOutCubic,
  filterMenuItems,
  findCurrentSectionIndex,
  formatBirthdayDdMm,
  formatCountdown,
  formatReservationSummary,
  interpolateScrollPosition,
  isValidDayMonth,
  resolveReleaseAutoScrollTarget,
  resolveSectionToggleTarget,
  validateClaimOffer,
  validateNewsletterEmail,
  validateReservation,
} from './rosaLogic';

test('filterMenuItems returns only dishes for the selected category', () => {
  const starters = filterMenuItems(MENU_ITEMS, 'small-plates');
  assert.equal(starters.length, 3);
  assert.ok(starters.every((item) => item.category === 'small-plates'));

  const infusions = filterMenuItems(MENU_ITEMS, 'roastery-infusions');
  assert.equal(infusions.length, 3);
  assert.equal(infusions[0].name, 'Single-Origin Pour-Over Coffee');
});

test('validateReservation rejects empty or invalid inputs and accepts valid bookings', () => {
  const invalid = validateReservation({
    guestName: 'A',
    email: 'not-an-email',
    date: '',
    time: '',
    partySize: 20,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.guestName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.date);
  assert.ok(invalid.errors.time);
  assert.ok(invalid.errors.partySize);

  const valid = validateReservation({
    guestName: 'Ananya S.',
    email: 'ananya@example.com',
    date: '2026-12-28',
    time: '19:30',
    partySize: 4,
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
  assert.equal(
    formatReservationSummary({
      guestName: 'Ananya S.',
      email: 'ananya@example.com',
      date: '2026-12-28',
      time: '19:30',
      partySize: 4,
    }),
    'Table confirmed for Ananya S. (4 guests) on 2026-12-28 at 19:30.'
  );
});

test('validateNewsletterEmail validates email syntax', () => {
  assert.equal(validateNewsletterEmail('guest@rosa-kolkata.com'), true);
  assert.equal(validateNewsletterEmail('invalid-email'), false);
});

test('computeScrollState switches header and 3-dot indicator contrast across dark and light bands', () => {
  const heroBands = [
    { id: 'hero-story' as const, dotIndex: 0 as const, top: 0, bottom: 900, isDark: true },
    { id: 'hero-story' as const, dotIndex: 0 as const, top: 901, bottom: 1500, isDark: false },
    { id: 'blend-culinary' as const, dotIndex: 1 as const, top: 1501, bottom: 2000, isDark: true },
    { id: 'menu-testimonials' as const, dotIndex: 2 as const, top: 2001, bottom: 2800, isDark: false },
  ];

  const heroState = computeScrollState({ scrollY: 0, viewportHeight: 900, bands: heroBands });
  assert.equal(heroState.scrolledHeader, false);
  assert.equal(heroState.tone, 'light-dots');
  assert.equal(heroState.dotIndex, 0);

  const storyBands = [
    { id: 'hero-story' as const, dotIndex: 0 as const, top: -900, bottom: 0, isDark: true },
    { id: 'hero-story' as const, dotIndex: 0 as const, top: 1, bottom: 700, isDark: false },
    { id: 'blend-culinary' as const, dotIndex: 1 as const, top: 701, bottom: 1200, isDark: true },
    { id: 'menu-testimonials' as const, dotIndex: 2 as const, top: 1201, bottom: 2000, isDark: false },
  ];

  const storyState = computeScrollState({ scrollY: 900, viewportHeight: 900, bands: storyBands });
  assert.equal(storyState.scrolledHeader, true);
  assert.equal(storyState.tone, 'dark-dots');
  assert.equal(storyState.dotIndex, 0);

  const blendBands = [
    { id: 'hero-story' as const, dotIndex: 0 as const, top: -1600, bottom: -700, isDark: true },
    { id: 'hero-story' as const, dotIndex: 0 as const, top: -699, bottom: 100, isDark: false },
    { id: 'blend-culinary' as const, dotIndex: 1 as const, top: 101, bottom: 600, isDark: true },
    { id: 'menu-testimonials' as const, dotIndex: 2 as const, top: 601, bottom: 1400, isDark: false },
  ];

  const blendState = computeScrollState({ scrollY: 1600, viewportHeight: 900, bands: blendBands });
  assert.equal(blendState.dotIndex, 1);
  assert.equal(blendState.tone, 'light-dots');
});

test('computeParallaxOffset applies gentle speed on mobile/tablet and disables on reduced motion', () => {
  assert.equal(
    computeParallaxOffset({ elementCenterOffset: 200, viewportWidth: 390, reducedMotion: false, speed: 0.25 }),
    28
  );
  assert.equal(
    computeParallaxOffset({ elementCenterOffset: 200, viewportWidth: 1440, reducedMotion: true }),
    0
  );
  assert.equal(
    computeParallaxOffset({ elementCenterOffset: 200, viewportWidth: 900, reducedMotion: false, speed: 0.25 }),
    36
  );
  assert.equal(
    computeParallaxOffset({ elementCenterOffset: 200, viewportWidth: 1440, reducedMotion: false, speed: 0.25 }),
    50
  );
});

test('computeChapterScrollProgress and computeChapterNodeOpacity enforce 1 / 0.5 / 0 visibility rule', () => {
  const anchors = [0, 800, 1400, 2000, 2800, 3400];
  assert.equal(computeChapterScrollProgress(0, anchors), 0);
  assert.equal(computeChapterScrollProgress(1100, anchors), 1.5);
  assert.equal(computeChapterScrollProgress(3400, anchors), 5);

  // At chapter index 2 (progress = 2): index 2 is 1, indices 1 & 3 are 0.5, others are 0
  assert.equal(computeChapterNodeOpacity(0, 2), 0);
  assert.equal(computeChapterNodeOpacity(1, 2), 0.5);
  assert.equal(computeChapterNodeOpacity(2, 2), 1);
  assert.equal(computeChapterNodeOpacity(3, 2), 0.5);
  assert.equal(computeChapterNodeOpacity(4, 2), 0);
  assert.equal(computeChapterNodeOpacity(5, 2), 0);
});

test('smooth scroll easing, duration, and interpolation produce slower weighted curves', () => {
  assert.equal(easeInOutCubic(-0.2), 0);
  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(0.5), 0.5);
  assert.equal(easeInOutCubic(1), 1);
  assert.equal(easeInOutCubic(1.5), 1);
  // Symmetric gentle start and slow settle
  assert.ok(easeInOutCubic(0.1) < 0.05);
  assert.ok(easeInOutCubic(0.9) > 0.95);

  assert.equal(computeSmoothScrollDuration(0), 0);
  assert.equal(computeSmoothScrollDuration(900), 1215);
  assert.equal(computeSmoothScrollDuration(-4500), 2475);
  assert.equal(computeSmoothScrollDuration(8000), 2600);

  assert.equal(
    interpolateScrollPosition({ startY: 4000, targetY: 0, progress: 0 }),
    4000
  );
  assert.equal(
    interpolateScrollPosition({ startY: 4000, targetY: 0, progress: 0.5 }),
    2000
  );
  assert.equal(
    interpolateScrollPosition({ startY: 4000, targetY: 0, progress: 1 }),
    0
  );
});

test('validateClaimOffer enforces required fields, optional email, and valid DD-MM dates', () => {
  assert.equal(isValidDayMonth('29', '02'), true);
  assert.equal(isValidDayMonth('30', '02'), false);
  assert.equal(isValidDayMonth('31', '04'), false);
  assert.equal(isValidDayMonth('15', '08'), true);
  assert.equal(formatBirthdayDdMm('5', '9'), '05-09');

  const invalid = validateClaimOffer({
    firstName: 'A',
    birthDay: '31',
    birthMonth: '02',
    email: 'bad-email',
    consent: false,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.firstName);
  assert.ok(invalid.errors.birthday);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.consent);

  const validWithoutEmail = validateClaimOffer({
    firstName: 'Maya',
    birthDay: '14',
    birthMonth: '07',
    email: '',
    consent: true,
  });
  assert.equal(validWithoutEmail.valid, true);
  assert.deepEqual(validWithoutEmail.errors, {});

  const validWithEmail = validateClaimOffer({
    firstName: 'Niran',
    birthDay: '29',
    birthMonth: '02',
    email: 'niran@example.com',
    consent: true,
  });
  assert.equal(validWithEmail.valid, true);
});

test('formatCountdown formats MM:SS cleanly and clamps below zero', () => {
  assert.equal(formatCountdown(300), '05:00');
  assert.equal(formatCountdown(65), '01:05');
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(-12), '00:00');
});

test('computeSectionScrollProgress and computeDirectionalScrollMotion calculate multi-axis scroll transforms', () => {
  // Centered in viewport => progress === 0 => zero translation, base scale
  const centeredProgress = computeSectionScrollProgress({
    sectionTop: 200,
    sectionHeight: 500,
    viewportHeight: 900,
  });
  assert.equal(centeredProgress, 0);

  const centeredMotion = computeDirectionalScrollMotion({
    progress: centeredProgress,
    viewportWidth: 1440,
    reducedMotion: false,
    vector: { vx: -78, vy: 42, baseScale: 1.18, scaleRange: 0.06 },
  });
  assert.deepEqual(centeredMotion, { x: 0, y: 0, scale: 1.18 });

  // Below viewport center => clamped <= 1.25, opposite sides produce opposite signs
  const enteringProgress = computeSectionScrollProgress({
    sectionTop: 950,
    sectionHeight: 500,
    viewportHeight: 900,
  });
  assert.equal(enteringProgress, 1.25);

  const fromLeft = computeDirectionalScrollMotion({
    progress: enteringProgress,
    viewportWidth: 1440,
    reducedMotion: false,
    vector: { vx: -80, vy: -24 },
  });
  const fromRight = computeDirectionalScrollMotion({
    progress: enteringProgress,
    viewportWidth: 1440,
    reducedMotion: false,
    vector: { vx: 88, vy: 32 },
  });
  assert.equal(fromLeft.x, -100);
  assert.equal(fromLeft.y, -30);
  assert.equal(fromRight.x, 110);
  assert.equal(fromRight.y, 40);

  // Mobile dampening & opt-out (mobileXFactor: 0)
  const mobileCard = computeDirectionalScrollMotion({
    progress: 1,
    viewportWidth: 390,
    reducedMotion: false,
    vector: { vx: -58, vy: 42, mobileXFactor: 0, mobileYFactor: 0.6 },
  });
  assert.deepEqual(mobileCard, { x: 0, y: 25.2, scale: 1 });

  // Reduced motion zeroes everything
  const reduced = computeDirectionalScrollMotion({
    progress: 1,
    viewportWidth: 1440,
    reducedMotion: true,
    vector: { vx: -80, vy: 40, baseScale: 1.18, scaleRange: 0.06 },
  });
  assert.deepEqual(reduced, { x: 0, y: 0, scale: 1 });

  // Outward separation keeps left tile left and right tile right even at negative progress
  const leftExited = computeDirectionalScrollMotion({
    progress: -1,
    viewportWidth: 1440,
    reducedMotion: false,
    vector: { vx: 0, vy: -24, ox: -36, oy: -18 },
  });
  const rightExited = computeDirectionalScrollMotion({
    progress: -1,
    viewportWidth: 1440,
    reducedMotion: false,
    vector: { vx: 0, vy: 28, ox: 36, oy: -18 },
  });
  assert.ok(leftExited.x < 0 && rightExited.x > 0);
  assert.equal(leftExited.y, 6);
  assert.equal(rightExited.y, -46);
});

test('resolveSectionToggleTarget toggles cleanly between sections, skips gaps in direction, and preserves tall sections', () => {
  const desktopSections = [
    { selector: '#hero', top: 0, bottom: 900, height: 900 },
    { selector: '#story', top: 900, bottom: 1610, height: 710 },
    { selector: '#blend', top: 1610, bottom: 2070, height: 460 },
    { selector: '#reservations', top: 2070, bottom: 2780, height: 710 },
    { selector: '#menu', top: 3200, bottom: 3950, height: 750 },
    { selector: 'footer', top: 4470, bottom: 5000, height: 530 },
  ];

  // From top of hero, scrolling down jumps to centered #story, scrolling up returns null
  assert.equal(
    resolveSectionToggleTarget({
      sections: desktopSections,
      currentScrollY: 0,
      maxScrollY: 4100,
      viewportHeight: 900,
      headerOffset: 72,
      direction: -1,
    }),
    null
  );

  const heroDown = resolveSectionToggleTarget({
    sections: desktopSections,
    currentScrollY: 0,
    maxScrollY: 4100,
    viewportHeight: 900,
    headerOffset: 72,
    direction: 1,
  });
  assert.equal(heroDown?.targetSelector, '#story');
  assert.equal(heroDown?.targetY, 769);

  // Midpoint inside gap (between #reservations bottom=100 and #menu top=520) jumps forward on +1, back on -1
  const gapSections = desktopSections.map((s) => ({
    ...s,
    top: s.top - 2680,
    bottom: s.bottom - 2680,
  }));
  const gapDown = resolveSectionToggleTarget({
    sections: gapSections,
    currentScrollY: 2680,
    maxScrollY: 4100,
    viewportHeight: 900,
    headerOffset: 72,
    direction: 1,
  });
  assert.equal(gapDown?.targetSelector, '#menu');

  const gapUp = resolveSectionToggleTarget({
    sections: gapSections,
    currentScrollY: 2680,
    maxScrollY: 4100,
    viewportHeight: 900,
    headerOffset: 72,
    direction: -1,
  });
  assert.equal(gapUp?.targetSelector, '#reservations');

  // Tall mobile section extending beyond viewport lets normal scroll finish before toggling
  const tallMobile = [
    { selector: '#hero', top: -700, bottom: 0, height: 700 },
    { selector: '#story', top: 0, bottom: 1080, height: 1080 },
    { selector: '#blend', top: 1080, bottom: 1540, height: 460 },
  ];
  assert.equal(
    resolveSectionToggleTarget({
      sections: tallMobile,
      currentScrollY: 700,
      maxScrollY: 2000,
      viewportHeight: 844,
      headerOffset: 72,
      direction: 1,
    }),
    null
  );
});

test('resolveReleaseAutoScrollTarget continues smoothly from release point and optimizes back-scroll', () => {
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.ok(easeOutCubic(0.25) > 0.5);
  assert.equal(computeReleaseScrollDuration(100), 315);
  assert.equal(computeReleaseScrollDuration(1000), 680);

  const atBottomSections = [
    { selector: '#hero', top: -4214, bottom: -3314, height: 900 },
    { selector: '#story', top: -3314, bottom: -2631, height: 683 },
    { selector: '#blend', top: -2631, bottom: -2171, height: 460 },
    { selector: '#reservations', top: -2171, bottom: -1489, height: 683 },
    { selector: '#menu', top: -1069, bottom: -229, height: 840 },
    { selector: '#testimonials', top: -229, bottom: 329, height: 557 },
    { selector: '#footer', top: 353, bottom: 900, height: 547 },
  ];

  // At bottom, active section is footer (index 6)
  const footerStartIdx = findCurrentSectionIndex({
    sections: atBottomSections,
    currentScrollY: 4214,
    maxScrollY: 4214,
    viewportHeight: 900,
  });
  assert.equal(footerStartIdx, 6);

  // Back-scrolling 180px from footer crosses midpoint into #testimonials; must still land on #testimonials (index 5), never skip to #menu
  const draggedUpFromFooter = atBottomSections.map((s) => ({
    ...s,
    top: s.top + 180,
    bottom: s.bottom + 180,
  }));
  const backFromFooter = resolveReleaseAutoScrollTarget({
    sections: draggedUpFromFooter,
    startIndex: footerStartIdx,
    startScrollY: 4214,
    currentScrollY: 4034,
    maxScrollY: 4214,
    viewportHeight: 900,
    headerOffset: 72,
  });
  assert.equal(backFromFooter?.targetSelector, '#testimonials');
  assert.equal(backFromFooter?.targetIndex, 5);

  // Micro jitter (< 14px) does not trigger auto-scroll
  const tinyJiggle = resolveReleaseAutoScrollTarget({
    sections: atBottomSections,
    startIndex: 6,
    startScrollY: 4214,
    currentScrollY: 4206,
    maxScrollY: 4214,
    viewportHeight: 900,
    headerOffset: 72,
  });
  assert.equal(tinyJiggle, null);

  // Mobile tall section lets user read inside section until bottom edge, then releases to next section
  const mobileStoryTop = [
    { selector: '#hero', top: -720, bottom: 0, height: 720 },
    { selector: '#story', top: 0, bottom: 1080, height: 1080 },
    { selector: '#blend', top: 1080, bottom: 1540, height: 460 },
  ];
  assert.equal(
    resolveReleaseAutoScrollTarget({
      sections: mobileStoryTop,
      startIndex: 1,
      startScrollY: 720,
      currentScrollY: 820,
      maxScrollY: 2200,
      viewportHeight: 844,
      headerOffset: 72,
    }),
    null
  );

  // Mobile footer slightly taller than viewport (922px vs 844px) back-scrolls cleanly to #testimonials
  const mobileBottomSections = [
    { selector: '#hero', top: -4772, bottom: -3928, height: 844 },
    { selector: '#story', top: -3928, bottom: -3156, height: 772 },
    { selector: '#blend', top: -3156, bottom: -2696, height: 460 },
    { selector: '#reservations', top: -2696, bottom: -1979, height: 717 },
    { selector: '#menu', top: -1559, bottom: -703, height: 856 },
    { selector: '#testimonials', top: -703, bottom: -103, height: 600 },
    { selector: '#footer', top: -78, bottom: 844, height: 922 },
  ];
  const mobileBackFromFooter = resolveReleaseAutoScrollTarget({
    sections: mobileBottomSections.map((s) => ({ ...s, top: s.top + 80, bottom: s.bottom + 80 })),
    startIndex: 6,
    startScrollY: 4772,
    currentScrollY: 4692,
    maxScrollY: 4772,
    viewportHeight: 844,
    headerOffset: 72,
  });
  assert.equal(mobileBackFromFooter?.targetSelector, '#testimonials');

  // Wheel fallbackDeltaPx resolves cleanly when raw scroll delta is small
  const wheelFallback = resolveReleaseAutoScrollTarget({
    sections: atBottomSections.map((s) => ({ ...s, top: s.top + 4214, bottom: s.bottom + 4214 })),
    startIndex: 0,
    startScrollY: 0,
    currentScrollY: 0,
    maxScrollY: 4214,
    viewportHeight: 900,
    headerOffset: 72,
    fallbackDeltaPx: 120,
  });
  assert.equal(wheelFallback?.targetSelector, '#story');
});

test('computeHero3DDepth and computeBanner3DDepth produce strong multi-plane 3D transforms with scroll and honor reduced motion', async () => {
  const { computeHero3DDepth, computeBanner3DDepth } = await import('./rosaLogic.ts');

  const heroMid = computeHero3DDepth({
    scrollY: 450,
    heroHeight: 900,
    viewportWidth: 1440,
    reducedMotion: false,
  });
  assert.ok(heroMid.bgY > 150 && heroMid.bgScale > 1.12 && heroMid.bgRotateX < -1.5);
  assert.ok(heroMid.fgY < -40 && heroMid.fgScale > 1.04 && heroMid.fgRotateX > 3);

  const heroReduced = computeHero3DDepth({
    scrollY: 450,
    heroHeight: 900,
    viewportWidth: 1440,
    reducedMotion: true,
  });
  assert.equal(heroReduced.bgY, 0);
  assert.equal(heroReduced.bgRotateX, 0);
  assert.equal(heroReduced.fgY, 0);
  assert.equal(heroReduced.fgOpacity, 1);

  const bannerEntering = computeBanner3DDepth({
    elementCenterOffset: 420,
    viewportHeight: 900,
    viewportWidth: 1440,
    reducedMotion: false,
    speed: 0.46,
  });
  const bannerCentered = computeBanner3DDepth({
    elementCenterOffset: 0,
    viewportHeight: 900,
    viewportWidth: 1440,
    reducedMotion: false,
    speed: 0.46,
  });
  const bannerExiting = computeBanner3DDepth({
    elementCenterOffset: -420,
    viewportHeight: 900,
    viewportWidth: 1440,
    reducedMotion: false,
    speed: 0.46,
  });

  assert.ok(bannerEntering.bgY < -100 && bannerExiting.bgY > 100);
  assert.ok(bannerExiting.bgScale > bannerCentered.bgScale && bannerCentered.bgScale > bannerEntering.bgScale);
  assert.ok(bannerEntering.bgRotateX > 2 && bannerExiting.bgRotateX < -2);
  assert.equal(bannerCentered.fgOpacity, 1);
  assert.ok(bannerCentered.fgScale > bannerEntering.fgScale);

  const bannerMobile = computeBanner3DDepth({
    elementCenterOffset: 300,
    viewportHeight: 844,
    viewportWidth: 390,
    reducedMotion: false,
    speed: 0.46,
  });
  assert.ok(Math.abs(bannerMobile.bgY) >= 85 && Math.abs(bannerMobile.bgRotateX) >= 1.5);
});

test('shouldEnableAutoScrollForInput enables auto-scroll for mouse wheel and disables all touch scrolling', async () => {
  const { shouldEnableAutoScrollForInput } = await import('./rosaLogic.ts');

  assert.equal(
    shouldEnableAutoScrollForInput({
      inputSource: 'touch',
      touchActive: false,
      msSinceLastTouch: 5000,
    }),
    false
  );
  assert.equal(
    shouldEnableAutoScrollForInput({
      inputSource: 'wheel',
      touchActive: true,
      msSinceLastTouch: 0,
    }),
    false
  );
  assert.equal(
    shouldEnableAutoScrollForInput({
      inputSource: 'wheel',
      touchActive: false,
      msSinceLastTouch: 300,
    }),
    false
  );
  assert.equal(
    shouldEnableAutoScrollForInput({
      inputSource: 'wheel',
      touchActive: false,
      msSinceLastTouch: 2000,
    }),
    true
  );
});

test('computeScrollFadeOpacity smoothly fades images in and out around viewport center and honors reduced motion', async () => {
  const { computeScrollFadeOpacity } = await import('./rosaLogic.ts');

  assert.equal(
    computeScrollFadeOpacity({ progress: 0, reducedMotion: false }),
    1
  );
  assert.equal(
    computeScrollFadeOpacity({ progress: 0.25, reducedMotion: false }),
    1
  );

  const entering = computeScrollFadeOpacity({ progress: 0.85, reducedMotion: false });
  const exiting = computeScrollFadeOpacity({ progress: -0.85, reducedMotion: false });
  assert.equal(entering, exiting);
  assert.ok(entering > 0.06 && entering < 0.8);

  const farOut = computeScrollFadeOpacity({ progress: 1.25, reducedMotion: false });
  assert.equal(farOut, 0.06);

  const staggeredEarly = computeScrollFadeOpacity({
    progress: 0.75,
    reducedMotion: false,
    staggerOffset: 0.1,
  });
  const baseAtSame = computeScrollFadeOpacity({
    progress: 0.75,
    reducedMotion: false,
    staggerOffset: 0,
  });
  assert.ok(staggeredEarly < baseAtSame);

  assert.equal(
    computeScrollFadeOpacity({ progress: 1.25, reducedMotion: true }),
    1
  );
});






