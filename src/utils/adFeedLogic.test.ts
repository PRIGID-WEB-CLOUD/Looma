import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AdEventReplayGuard,
  buildLoomaPlacementSlots,
  computeRequiredFeedAdSlots,
  deduplicateAds,
  extractCloudflareCountry,
  inferDeviceCategory,
  interleaveAdsIntoFeed,
  isStrictHttpsUrl,
  parseExcludeIdsParam,
  pickReelAdAfterIndex,
  pickStoryAdAfterGroupIndex,
  sanitizeServedAd,
  type ServedAd,
} from './adFeedLogic';

function makeAd(overrides: Partial<ServedAd> = {}): ServedAd {
  return {
    campaignId: 'cmp_1',
    creativeId: 'crt_1',
    advertiserName: 'Atlas Coffee',
    title: 'Fresh Single-Origin Roast',
    description: 'Delivered weekly from certified farms.',
    mediaUrl: 'https://cdn.example.com/ad-1.jpg',
    mediaType: 'image',
    destinationUrl: 'https://atlascoffee.example.com/offer',
    ctaText: 'Learn more',
    sponsoredLabel: 'Sponsored',
    requestId: 'req_1',
    tracking: {
      impressionToken: 'imp_tok_1',
      clickToken: 'clk_tok_1',
    },
    ...overrides,
  };
}

test('isStrictHttpsUrl accepts valid https:// URLs and rejects all non-https schemes', () => {
  assert.equal(isStrictHttpsUrl('https://example.com/landing?ref=looma'), true);
  assert.equal(isStrictHttpsUrl('HTTPS://CDN.EXAMPLE.COM/media/spot.mp4'), true);

  assert.equal(isStrictHttpsUrl('http://example.com/insecure'), false);
  assert.equal(isStrictHttpsUrl('javascript:alert(1)'), false);
  assert.equal(isStrictHttpsUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isStrictHttpsUrl('//evil.example.com/x.png'), false);
  assert.equal(isStrictHttpsUrl('/relative/path'), false);
  assert.equal(isStrictHttpsUrl('https://user:pass@example.com/'), false);
  assert.equal(isStrictHttpsUrl(''), false);
  assert.equal(isStrictHttpsUrl(null), false);
});

test('sanitizeServedAd validates destinationUrl and mediaUrl strictly with https://', () => {
  const valid = sanitizeServedAd({
    requestId: 'req_abc',
    placementId: 'plc_looma_feed_native',
    ad: {
      campaignId: 'cmp_atlas',
      campaignName: 'Atlas Goods',
      creativeId: 'crt_atlas_1',
      format: 'video',
      title: 'Shop Atlas Goods',
      description: 'Autumn essentials.',
      mediaUrl: 'https://cdn.example.com/promo.mp4',
      destinationUrl: 'https://atlasgoods.example.com/shop',
      ctaText: 'Shop now',
      sponsoredLabel: 'Sponsored · Looma Ads',
    },
    tracking: {
      impressionToken: 'imp_1',
      clickToken: 'clk_1',
      videoToken: 'vid_1',
    },
  });

  assert.ok(valid);
  assert.equal(valid.campaignId, 'cmp_atlas');
  assert.equal(valid.advertiserName, 'Atlas Goods');
  assert.equal(valid.mediaType, 'video');
  assert.equal(valid.sponsoredLabel, 'Sponsored');
  assert.equal(valid.tracking?.videoToken, 'vid_1');

  // Reject http:// destinationUrl
  assert.equal(
    sanitizeServedAd({
      requestId: 'req_bad_dest',
      ad: {
        campaignId: 'cmp_bad',
        title: 'Bad Ad',
        destinationUrl: 'http://insecure.example.com',
        mediaUrl: 'https://cdn.example.com/ok.jpg',
      },
    }),
    null
  );

  // Reject javascript: or http:// mediaUrl
  assert.equal(
    sanitizeServedAd({
      requestId: 'req_bad_media',
      ad: {
        campaignId: 'cmp_bad_2',
        title: 'Bad Media Ad',
        destinationUrl: 'https://ok.example.com',
        mediaUrl: 'http://insecure-media.example.com/img.png',
      },
    }),
    null
  );

  // Resolve safe root-relative mediaUrl from looma-ads against https:// LOOMA_ADS_URL
  const withRelativeMedia = sanitizeServedAd(
    {
      requestId: 'req_rel',
      ad: {
        campaignId: 'cmp_rel',
        campaignName: 'Looma commerce',
        title: 'Relative Media Ad',
        destinationUrl: 'https://looma.prigidcollection.workers.dev/marketplace',
        mediaUrl: '/api/media/med_123.png',
      },
    },
    { mediaBaseUrl: 'https://looma-ads.prigidcollection.workers.dev' }
  );
  assert.ok(withRelativeMedia);
  assert.equal(
    withRelativeMedia.mediaUrl,
    'https://looma-ads.prigidcollection.workers.dev/api/media/med_123.png'
  );

  // Reject protocol-relative //evil.example even when mediaBaseUrl is set
  assert.equal(
    sanitizeServedAd(
      {
        requestId: 'req_proto_rel',
        ad: {
          campaignId: 'cmp_proto_rel',
          title: 'Protocol Relative',
          destinationUrl: 'https://ok.example.com',
          mediaUrl: '//evil.example.com/x.png',
        },
      },
      { mediaBaseUrl: 'https://looma-ads.prigidcollection.workers.dev' }
    ),
    null
  );
});

test('extractCloudflareCountry ignores invalid values and normalizes valid ISO codes', () => {
  assert.equal(extractCloudflareCountry('gh'), 'GH');
  assert.equal(extractCloudflareCountry('GB'), 'GB');
  assert.equal(extractCloudflareCountry('XX'), 'US');
  assert.equal(extractCloudflareCountry('T1'), 'US');
  assert.equal(extractCloudflareCountry('USA'), 'US');
  assert.equal(extractCloudflareCountry(undefined), 'US');
});

test('inferDeviceCategory detects mobile, tablet, desktop cleanly', () => {
  assert.equal(inferDeviceCategory('tablet', 'Mozilla/5.0'), 'tablet');
  assert.equal(inferDeviceCategory(undefined, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)'), 'mobile');
  assert.equal(inferDeviceCategory(undefined, 'Mozilla/5.0 (iPad; CPU OS 17_0)'), 'tablet');
  assert.equal(inferDeviceCategory(undefined, 'Mozilla/5.0 (Macintosh; Intel Mac OS X)'), 'desktop');
});

test('deduplicateAds and interleaveAdsIntoFeed prevent repeats and respect hidden ads', () => {
  const ads = [
    makeAd({ campaignId: 'cmp_1', creativeId: 'crt_1', requestId: 'r1' }),
    makeAd({ campaignId: 'cmp_1', creativeId: 'crt_1b', requestId: 'r2' }),
    makeAd({ campaignId: 'cmp_2', creativeId: 'crt_2', requestId: 'r3' }),
    makeAd({ campaignId: 'cmp_3', creativeId: 'crt_3', requestId: 'r4' }),
  ];

  const deduped = deduplicateAds(ads, new Set(['cmp_2']));
  assert.deepEqual(
    deduped.map((a) => a.campaignId),
    ['cmp_1', 'cmp_3']
  );

  const posts = Array.from({ length: 9 }, (_, i) => ({ id: `post_${i + 1}` }));
  const timeline = interleaveAdsIntoFeed(posts, ads, 3, new Set());
  const adEntries = timeline.filter((e) => e.kind === 'ad');
  assert.equal(adEntries.length, 3);
  assert.deepEqual(
    adEntries.map((e) => (e.kind === 'ad' ? e.ad.campaignId : '')),
    ['cmp_1', 'cmp_2', 'cmp_3']
  );

  assert.equal(computeRequiredFeedAdSlots(2, 3), 0);
  assert.equal(computeRequiredFeedAdSlots(3, 3), 1);
  assert.equal(computeRequiredFeedAdSlots(6, 3), 2);
  assert.equal(computeRequiredFeedAdSlots(9, 3), 3);
  assert.equal(computeRequiredFeedAdSlots(3), 1);
});

test('story and reel ad helpers place unique ads between items cleanly', () => {
  const ads = [
    makeAd({ campaignId: 'cmp_a', creativeId: 'crt_a', requestId: 'ra' }),
    makeAd({ campaignId: 'cmp_b', creativeId: 'crt_b', requestId: 'rb' }),
  ];

  assert.equal(pickStoryAdAfterGroupIndex(0, 1, ads), null);
  assert.equal(pickStoryAdAfterGroupIndex(0, 3, ads)?.campaignId, 'cmp_a');
  assert.equal(pickStoryAdAfterGroupIndex(1, 3, ads), null);
  assert.equal(pickStoryAdAfterGroupIndex(2, 5, ads)?.campaignId, 'cmp_b');

  assert.equal(pickReelAdAfterIndex(0, 1, ads), null);
  assert.equal(pickReelAdAfterIndex(0, 2, ads)?.campaignId, 'cmp_a');
  assert.equal(pickReelAdAfterIndex(1, 5, ads)?.campaignId, 'cmp_a');
  assert.equal(pickReelAdAfterIndex(3, 5, ads)?.campaignId, 'cmp_b');
});

test('AdEventReplayGuard enforces single-use consumption per event type & request/jti', () => {
  const guard = new AdEventReplayGuard(100);
  const now = 1_700_000_000_000;
  const exp = now + 600_000;

  assert.deepEqual(guard.tryConsume('view', 'jti_view_1', 'req_1', exp, now), {
    accepted: true,
  });
  // Replay of same view token fails
  assert.deepEqual(guard.tryConsume('view', 'jti_view_1', 'req_1', exp, now + 100), {
    accepted: false,
    reason: 'duplicate_event',
  });
  // Same requestId with different jti for view also fails
  assert.deepEqual(guard.tryConsume('view', 'jti_view_2', 'req_1', exp, now + 200), {
    accepted: false,
    reason: 'duplicate_event',
  });
  // Click for same requestId with its own jti succeeds once, then rejects replay
  assert.deepEqual(guard.tryConsume('click', 'jti_click_1', 'req_1', exp, now + 300), {
    accepted: true,
  });
  assert.deepEqual(guard.tryConsume('click', 'jti_click_1', 'req_1', exp, now + 400), {
    accepted: false,
    reason: 'duplicate_event',
  });
});

test('parseExcludeIdsParam and buildLoomaPlacementSlots sanitize bounds', () => {
  const excluded = parseExcludeIdsParam('cmp_1, cmp_2, invalid id!, cmp_3');
  assert.deepEqual(Array.from(excluded), ['cmp_1', 'cmp_2', 'cmp_3']);

  const slots = buildLoomaPlacementSlots(4, 1);
  assert.equal(slots.length, 4);
  assert.equal(slots[0].placementId, 'plc_looma_feed_infeed');
});
