import assert from 'node:assert/strict';
import test from 'node:test';
import type { BusinessMembership, BusinessProfile } from '../types/business';
import {
  BUSINESS_CAPABILITY_KEYS,
  PERSONAL_CAPABILITY_KEYS,
  assertBusinessCapability,
  canFulfillMarketplaceOrderForAccount,
  canManageMarketplaceProductForAccount,
  hasAccountCapability,
  resolveAccountCapabilities,
  resolveEffectivePublishIdentity,
} from './accountCapabilities';

function makeMembership(
  role: BusinessMembership['role'],
  businessProfileId = 'bp_studio',
  status: BusinessMembership['status'] = 'ACTIVE'
): BusinessMembership {
  return {
    id: `${businessProfileId}_u1`,
    businessProfileId,
    uid: 'u1',
    role,
    status,
    invitedByUid: 'u1',
    createdAtMs: 1_700_000_000_000,
    updatedAtMs: 1_700_000_000_000,
  };
}

const sampleBusiness: BusinessProfile = {
  id: 'bp_studio',
  slug: 'north-studio',
  displayName: 'North Studio',
  category: 'Design',
  bio: 'Design studio',
  logoUrl: '',
  bannerUrl: '',
  currency: 'USD',
  ownerUid: 'u1',
  status: 'ACTIVE',
  verified: false,
  followersCount: 12,
  createdAtMs: 1_700_000_000_000,
  updatedAtMs: 1_700_000_000_000,
};

test('personal user has ALL personal abilities and is BLOCKED from EVERY business-only action', () => {
  const caps = resolveAccountCapabilities({
    isAuthenticated: true,
    accountType: 'personal',
    memberships: [],
  });

  assert.equal(caps.accountTier, 'personal');
  assert.equal(caps.isBusinessUser, false);
  assert.equal(caps.activeBusinessRole, null);

  for (const key of PERSONAL_CAPABILITY_KEYS) {
    assert.equal(
      caps.personal[key],
      true,
      `Expected personal user to have personal capability "${key}"`
    );
    assert.equal(hasAccountCapability(caps, key), true);
  }

  for (const key of BUSINESS_CAPABILITY_KEYS) {
    assert.equal(
      caps.business[key],
      false,
      `Expected personal user to be BLOCKED from business capability "${key}"`
    );
    assert.equal(hasAccountCapability(caps, key), false);
    assert.throws(
      () => assertBusinessCapability(caps, key, key),
      /Personal accounts cannot perform/
    );
  }
});

test('personal user with only REVOKED or INVITED memberships stays strictly personal', () => {
  const caps = resolveAccountCapabilities({
    isAuthenticated: true,
    memberships: [
      makeMembership('OWNER', 'bp_old', 'REVOKED'),
      makeMembership('ADMIN', 'bp_pending', 'INVITED'),
    ],
  });

  assert.equal(caps.isBusinessUser, false);
  assert.equal(caps.accountTier, 'personal');
  for (const key of BUSINESS_CAPABILITY_KEYS) {
    assert.equal(caps.business[key], false);
  }
  for (const key of PERSONAL_CAPABILITY_KEYS) {
    assert.equal(caps.personal[key], true);
  }
});

test('business OWNER has EVERY personal ability PLUS EVERY business-only ability', () => {
  const caps = resolveAccountCapabilities({
    isAuthenticated: true,
    accountType: 'business',
    memberships: [makeMembership('OWNER')],
    activeBusinessProfileId: 'bp_studio',
  });

  assert.equal(caps.accountTier, 'business');
  assert.equal(caps.isBusinessUser, true);
  assert.equal(caps.activeBusinessRole, 'OWNER');

  for (const key of PERSONAL_CAPABILITY_KEYS) {
    assert.equal(
      caps.personal[key],
      true,
      `Expected business OWNER to retain personal capability "${key}"`
    );
  }

  for (const key of BUSINESS_CAPABILITY_KEYS) {
    assert.equal(
      caps.business[key],
      true,
      `Expected business OWNER to have business capability "${key}"`
    );
  }
});

test('business ADMIN, EDITOR, and VIEWER ALWAYS retain ALL personal abilities while scoping business-only abilities by role', () => {
  const adminCaps = resolveAccountCapabilities({
    isAuthenticated: true,
    memberships: [makeMembership('ADMIN')],
    activeBusinessProfileId: 'bp_studio',
  });
  const editorCaps = resolveAccountCapabilities({
    isAuthenticated: true,
    memberships: [makeMembership('EDITOR')],
    activeBusinessProfileId: 'bp_studio',
  });
  const viewerCaps = resolveAccountCapabilities({
    isAuthenticated: true,
    memberships: [makeMembership('VIEWER')],
    activeBusinessProfileId: 'bp_studio',
  });

  for (const caps of [adminCaps, editorCaps, viewerCaps]) {
    assert.equal(caps.isBusinessUser, true);
    for (const key of PERSONAL_CAPABILITY_KEYS) {
      assert.equal(
        caps.personal[key],
        true,
        `Business ${caps.activeBusinessRole} must retain personal capability "${key}"`
      );
    }
  }

  // ADMIN has all business abilities except deleting the business profile
  assert.equal(adminCaps.business.editBusinessProfile, true);
  assert.equal(adminCaps.business.manageBusinessTeam, true);
  assert.equal(adminCaps.business.deleteBusinessChatThread, true);
  assert.equal(adminCaps.business.provisionCommerceStore, true);
  assert.equal(adminCaps.business.deleteBusinessProfile, false);

  // EDITOR can publish, reply, moderate inbox messages, manage catalog & fulfill orders, but cannot edit profile/team/delete threads
  assert.equal(editorCaps.business.publishBusinessPost, true);
  assert.equal(editorCaps.business.publishBusinessStory, true);
  assert.equal(editorCaps.business.commentAsBusiness, true);
  assert.equal(editorCaps.business.replyAsBusinessInChat, true);
  assert.equal(editorCaps.business.deleteAnyBusinessInboxMessage, true);
  assert.equal(editorCaps.business.manageMarketplaceCatalog, true);
  assert.equal(editorCaps.business.fulfillSellerOrders, true);
  assert.equal(editorCaps.business.editBusinessProfile, false);
  assert.equal(editorCaps.business.deleteBusinessChatThread, false);

  // VIEWER can view workspace but cannot perform mutating business actions
  assert.equal(viewerCaps.business.viewBusinessWorkspace, true);
  assert.equal(viewerCaps.business.publishBusinessPost, false);
  assert.equal(viewerCaps.business.replyAsBusinessInChat, false);
  assert.equal(viewerCaps.business.fulfillSellerOrders, false);
});

test('resolveEffectivePublishIdentity lets business editors post as EITHER personal or business, while personal users and viewers stay personal', () => {
  const personalRes = resolveEffectivePublishIdentity({
    platformMode: 'business',
    activeBusinessProfile: null,
    activeBusinessRole: null,
  });
  assert.equal(personalRes.mode, 'personal');
  assert.equal(personalRes.businessProfile, null);
  assert.equal(personalRes.canSwitchBetweenPersonalAndBusiness, false);

  const viewerRes = resolveEffectivePublishIdentity({
    platformMode: 'business',
    activeBusinessProfile: sampleBusiness,
    activeBusinessRole: 'VIEWER',
  });
  assert.equal(viewerRes.mode, 'personal');
  assert.equal(viewerRes.businessProfile, null);
  assert.equal(viewerRes.canSwitchBetweenPersonalAndBusiness, false);

  const ownerBizDefault = resolveEffectivePublishIdentity({
    platformMode: 'business',
    activeBusinessProfile: sampleBusiness,
    activeBusinessRole: 'OWNER',
  });
  assert.equal(ownerBizDefault.mode, 'business');
  assert.equal(ownerBizDefault.businessProfile?.id, 'bp_studio');
  assert.equal(ownerBizDefault.canSwitchBetweenPersonalAndBusiness, true);

  const ownerChoosePersonal = resolveEffectivePublishIdentity({
    platformMode: 'business',
    activeBusinessProfile: sampleBusiness,
    activeBusinessRole: 'OWNER',
    preferPersonal: true,
  });
  assert.equal(ownerChoosePersonal.mode, 'personal');
  assert.equal(ownerChoosePersonal.businessProfile, null);
  assert.equal(ownerChoosePersonal.canSwitchBetweenPersonalAndBusiness, true);
});

test('marketplace catalog & seller order fulfillment block personal users and allow authorized business members', () => {
  const personalCaps = resolveAccountCapabilities({
    isAuthenticated: true,
    accountType: 'personal',
    memberships: [],
  });
  const businessCaps = resolveAccountCapabilities({
    isAuthenticated: true,
    accountType: 'business',
    memberships: [makeMembership('EDITOR', 'bp_studio')],
    activeBusinessProfileId: 'bp_studio',
  });

  // Personal user blocked even if product/order ownerUid matches
  assert.equal(
    canManageMarketplaceProductForAccount({
      capabilities: personalCaps,
      currentUid: 'u1',
      productOwnerUid: 'u1',
      productBusinessProfileId: 'bp_studio',
    }),
    false
  );
  assert.equal(
    canFulfillMarketplaceOrderForAccount({
      capabilities: personalCaps,
      currentUid: 'u1',
      orderStoreOwnerUid: 'u1',
      orderStoreBusinessProfileId: 'bp_studio',
    }),
    false
  );

  // Business EDITOR allowed for their managed business, blocked for another business
  assert.equal(
    canManageMarketplaceProductForAccount({
      capabilities: businessCaps,
      currentUid: 'u1',
      productOwnerUid: 'u_owner',
      productBusinessProfileId: 'bp_studio',
    }),
    true
  );
  assert.equal(
    canManageMarketplaceProductForAccount({
      capabilities: businessCaps,
      currentUid: 'u1',
      productOwnerUid: 'u_other',
      productBusinessProfileId: 'bp_other',
    }),
    false
  );
  assert.equal(
    canFulfillMarketplaceOrderForAccount({
      capabilities: businessCaps,
      currentUid: 'u1',
      orderStoreOwnerUid: 'u_owner',
      orderStoreBusinessProfileId: 'bp_studio',
    }),
    true
  );
});
