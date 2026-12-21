// The CMS publication status controls visibility in deployed environments.
// Keep offline review builds as coming-soon placeholders without database access.
export const legendsProfilesLive=process.env.NEXT_STATIC_REVIEW!=='1';
