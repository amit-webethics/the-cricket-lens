// Public profiles remain a static coming-soon directory until editorial launch.
// Enabling this in a future deployment restores the existing public CMS profiles.
export const legendsProfilesLive=process.env.LEGENDS_PROFILES_LIVE==='1'&&process.env.NEXT_STATIC_REVIEW!=='1';
