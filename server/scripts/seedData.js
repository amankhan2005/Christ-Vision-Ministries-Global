/**
 * Seed content. EVERY fact here comes from the client brief or the
 * "Christ Vision Ministries – Website Content & SEO Copy" document (sourced
 * from the 22 April 2026 Wayback snapshot). Anything unknown is left empty
 * with `confirmed: false` so the dashboard lists it under "Needs confirmation".
 * Copy that the SEO document marked as a "suggested draft" is seeded with
 * copyConfirmed/confirmed = false.
 */
import { SITE_PATHS as P, ministryPath } from '../config/sitePaths.js';

export const settings = {
  brandName: 'Christ Vision Ministries Global',
  shortName: 'CVM',
  tagline: { value: 'Raising Kingdom Leaders, Transforming Nations', confirmed: true, note: 'From client brief' },
  mission: 'Winning the lost. Teaching the Word. Loving the needy.',
  established: { value: '2015', confirmed: true, note: 'From client brief' },
  contact: {
    addressLine: '231 Main Street',
    city: 'Cherry Valley',
    region: 'MA',
    postalCode: '01611',
    country: 'US',
    phone: '508-455-5352',
    // Cell number exactly as supplied (9 digits — awaiting the church's confirmation of the full number).
    mobile: '508-873-571',
    email: 'info@christvisionministries.org',
  },
  // Sunday times appear in the approved design but are NOT yet confirmed by the church:
  // stored for editing, withheld from the public API until an admin confirms them.
  serviceTimes: [
    { label: 'Sunday Worship · Massachusetts', region: 'massachusetts', day: 'Sunday', time: '9:30 AM', location: 'Cherry Valley, MA', confirmed: false, note: 'From approved design — awaiting church confirmation', order: 1 },
    { label: 'Sunday Worship · Liberia', region: 'liberia', day: 'Sunday', time: '10:00 AM', location: 'Liberia, West Africa', confirmed: false, note: 'From approved design — awaiting church confirmation', order: 2 },
    { label: 'Bible Study', day: '', time: '', confirmed: false, order: 3 },
    { label: 'Praise Dance practice', day: 'Saturday', time: '11:00 am – 2:00 pm', location: '231 Main Street, Cherry Valley, MA', confirmed: true, order: 4 },
  ],
  liveStream: { provider: 'boxcast', url: 'https://boxcast.tv/channel/ucik9qfqbnbeetqr2rwy', embedUrl: '' },
  // YouTube = sermons and recorded video; BoxCast = live broadcasts. Facebook/Instagram
  // stay empty (hidden on the site) until the church supplies the real links.
  social: {
    youtube: 'https://www.youtube.com/channel/UC6OaHTpnRcTDO1P36ujRUSQ',
    boxcast: 'https://boxcast.tv/channel/ucik9qfqbnbeetqr2rwy',
  },
  // Official CVM channel (from the approved design): sermons and recorded services.
  youtube: { channelId: 'UC6OaHTpnRcTDO1P36ujRUSQ', autoPublish: true },
  footerText:
    'At Christ Vision Ministries, our mission calls us to devote ourselves to the love of mankind and to serving the needy and disenfranchised in our communities and the wider society, and to teach the Word of God for Christian discipleship (Matthew 25:34–40). The Vision Education Mission (VEM), an arm of CVM, works to provide free, quality education to the most vulnerable and needy children around the world.',
};

const VEM_PARA =
  'Through the Vision Education Mission (VEM), CVM works to provide free, quality education for the most vulnerable and needy children around the world, including through our Liberia branch.';

export const ministries = [
  {
    name: 'Evangelism', slug: 'evangelism', order: 1,
    homeBlurb: { value: 'Carrying the Gospel beyond our walls — winning the lost unto the salvation of Christ.', confirmed: false, note: 'Draft copy from approved design — confirm' }, tagline: 'Sharing the hope of Christ in our community',
    summary: 'Join the Evangelism Team and share Christ’s love in Cherry Valley, Worcester County and beyond.',
    body: 'Jesus told us to go and make disciples of all nations (Matthew 28:19). Our Evangelism Team takes that call into Cherry Valley, Worcester County and beyond, sharing the hope of Christ with people who need it most.\n\nWhen you join, you’ll:\n- Impact lives by bringing the good news to neighbors, friends and strangers\n- Grow spiritually as you learn to share your faith with confidence\n- Serve with a supportive team that prays, plans and goes out together\n\nIf you’re passionate about sharing Christ’s love, we’d love to have you.',
    coordinators: [], schedule: { confirmed: false }, copyConfirmed: true,
    seo: { title: 'Evangelism Ministry – Share the Gospel | Christ Vision Ministries', description: 'Join the Evangelism Team at Christ Vision Ministries in Cherry Valley, MA. Share Christ’s love, reach your community and grow in faith.' },
  },
  {
    name: 'Men Ministry', slug: 'men-ministry', order: 6,
    homeBlurb: { value: 'Brotherhood, accountability and servant leadership.', confirmed: false, note: 'Draft copy from approved design — confirm' }, tagline: 'Fellowship and the Word at Brunch 4 Brothers',
    summary: 'Christian men’s fellowship. Join Brunch 4 Brothers (B4B), our quarterly gathering for fellowship and Bible teaching.',
    body: 'Brothers, you’re invited to B4B (Brunch 4 Brothers), the Men Ministry’s quarterly gathering. Over a shared meal, we fellowship, encourage one another and study the Word of God together.\n\nOur calling doesn’t stop at the church door. The Men Ministry also reaches out to brothers in underserved areas, offering friendship, mentorship and the hope of Christ.',
    coordinators: [{ name: 'Bro. Prince Gweh', title: 'Coordinator', confirmed: true }],
    schedule: { value: 'Quarterly (Brunch 4 Brothers)', confirmed: false, note: 'Next B4B date, time and location not provided' }, copyConfirmed: true,
    seo: { title: 'Men’s Ministry & Brunch 4 Brothers | Christ Vision Ministries', description: 'Christian men’s fellowship in Cherry Valley, MA. Join Brunch 4 Brothers (B4B), our quarterly gathering for fellowship and Bible teaching.' },
  },
  {
    name: 'Women Ministry', slug: 'women-ministry', order: 5,
    homeBlurb: { value: 'Fellowship, prayer and discipleship among the women of CVM.', confirmed: false, note: 'Draft copy from approved design — confirm' }, tagline: 'Sisters growing together in faith and service',
    summary: 'Christian sisters growing in faith, prayer and service together.',
    body: 'The Women Ministry is a sisterhood of faith. We gather to pray, study God’s Word, encourage one another and serve our church and community with the love of Christ. Whether you’re new to faith or have walked with God for years, there’s a seat for you at our table.',
    coordinators: [{ name: 'Sis. Sarah Darkoma', title: 'Coordinator', confirmed: true }],
    schedule: { confirmed: false, note: 'Meeting day and time not provided' }, copyConfirmed: false,
    seo: { title: 'Women’s Ministry | Christ Vision Ministries, Cherry Valley MA', description: 'Join the Women Ministry at Christ Vision Ministries: Christian sisters growing in faith, prayer and service together in Cherry Valley, MA.' },
  },
  {
    // Public name per church decision: VisionKids. The 252 Kids curriculum reference is
    // omitted until the church confirms it is the curriculum in use.
    name: 'VisionKids', slug: 'childrens-ministry', order: 4, tagline: 'Children’s Ministry · Our Future Leaders',
    homeBlurb: { value: 'VisionKids — helping children grow in their faith.', confirmed: false, note: 'Draft copy from approved design — confirm' },
    summary: 'A safe, fun children’s ministry helping kids grow in wisdom, faith and friendship.',
    body: 'God First: Learn with Us Today\n\nLessons focus on three things every child needs: wisdom, faith and friendship. We teach them through engaging Bible stories, interactive small groups and worship.\n\nWith age-appropriate lessons and caring leaders, every child enjoys a safe, fun and life-changing journey with God.',
    coordinators: [{ name: 'Sis. Vanessa Gweh', title: 'Coordinator', confirmed: true }, { name: 'Sis. Suah Darkoma', title: 'Coordinator', confirmed: true }],
    schedule: { confirmed: false, note: 'Schedule not provided' }, copyConfirmed: true,
    seo: { title: 'VisionKids Children’s Ministry | Christ Vision Ministries', description: 'VisionKids, the children’s ministry of Christ Vision Ministries in Cherry Valley, MA, helps kids grow in wisdom, faith and friendship.' },
  },
  {
    name: 'Music Ministry', slug: 'music-ministry', order: 2, group: 'worship-and-praise',
    homeBlurb: { value: 'Leading the congregation in heartfelt praise and worship through uplifting music.', confirmed: false, note: 'Draft copy from approved design — confirm' }, tagline: 'Leading the church in praise and worship',
    summary: 'Sing, play and lead worship. Singers and musicians welcome.',
    body: 'The Music Ministry leads our church family in praise and worship every service. We believe music is a gift from God and a powerful way to bring hearts into His presence. Singers and musicians of every level who love to worship are welcome to join.',
    coordinators: [], schedule: { confirmed: false, note: 'Rehearsal day and time not provided' }, copyConfirmed: false,
    seo: { title: 'Music Ministry – Praise & Worship | Christ Vision Ministries', description: 'Sing, play and lead worship with the Music Ministry at Christ Vision Ministries in Cherry Valley, MA. Singers and musicians welcome.' },
  },
  {
    name: 'Praise Dance Ministry', shortName: 'Praise Dance', slug: 'praise-dance-ministry', order: 3, group: 'worship-and-praise',
    homeBlurb: { value: 'Worship expressed through movement, celebration and joy.', confirmed: false, note: 'Draft copy from approved design — confirm' }, tagline: 'Worshipping God through dance',
    summary: 'Worship through dance. Practice Saturdays 11 am–2 pm in Cherry Valley, MA.',
    body: 'God has given the body of Christ many talents to use in His worship. At CVM, we believe in the power of praise, and that we were created to worship our Creator at all times.\n\nLed by Sis. Beauty K. Zagabe, our praise dancers bring an excellent spirit and a deep passion for worship to every performance. New dancers are always welcome.',
    coordinators: [{ name: 'Sis. Beauty Konie-Zagabe', title: 'Coordinator', confirmed: true }],
    schedule: { value: 'Saturdays, 11:00 am – 2:00 pm', confirmed: true }, location: '231 Main Street, Cherry Valley, MA', copyConfirmed: true,
    seo: { title: 'Praise Dance Ministry | Christ Vision Ministries, Cherry Valley MA', description: 'Worship through dance with the Praise Dance Ministry at Christ Vision Ministries. Practice Saturdays 11 am–2 pm in Cherry Valley, MA.' },
  },
  {
    name: 'Media Ministry', slug: 'media-ministry', order: 7,
    homeBlurb: { value: 'Bringing services and teaching to all who worship with us online.', confirmed: false, note: 'Draft copy from approved design — confirm' }, tagline: 'Bringing our services to you online',
    summary: 'The team behind our sound, video and live stream.',
    body: 'The Media Ministry brings the Word beyond our walls. Our team runs the sound, video, slides and live stream, so members at home and family in Liberia can worship with us every week.\n\nInterested in cameras, sound or social media? No experience needed, because we’ll train you.',
    coordinators: [], schedule: { confirmed: false }, copyConfirmed: false,
    seo: { title: 'Media Ministry & Live Stream | Christ Vision Ministries', description: 'Watch Christ Vision Ministries services live online. Join the Media Ministry team behind our sound, video and live stream.' },
  },
  {
    name: 'Usher Ministry', slug: 'usher-ministry', order: 8,
    homeBlurb: { value: 'The first welcome at every gathering, serving with order and grace.', confirmed: false, note: 'Draft copy from approved design — confirm' }, tagline: 'The first warm welcome at every service',
    summary: 'Our ushers greet every guest with a smile and a warm welcome.',
    body: 'Ushers are the first face of the church at every service, and they’re key to the hospitality of God’s house. At CVM, our ushers will welcome you with a great smile, a warm hug and the love of God Almighty.\n\nWe believe everybody is someone very special in God. You are welcome in the family of Christ. Welcome!',
    coordinators: [{ name: 'Sis. Agnes Dao', title: 'Coordinator', confirmed: true }], schedule: { confirmed: false }, copyConfirmed: true,
    seo: { title: 'Usher Ministry – A Warm Welcome | Christ Vision Ministries', description: 'The Usher Ministry at Christ Vision Ministries greets every guest with a smile and a warm welcome. Join our hospitality team.' },
  },
].map((m) => ({
  ...m,
  status: 'published',
  body: m.body ? `${m.body}\n\n${VEM_PARA}` : VEM_PARA,
  seo: { ...m.seo, canonicalPath: ministryPath(m.slug) },
}));

/** Photos intentionally empty: real photographs must be supplied and identified by the church. */
export const leaders = [
  { name: 'Moses Z. Makor', honorific: 'Pst.', role: 'Senior Pastor / General Overseer', group: 'overseer', location: 'Massachusetts, USA', order: 1,
    bio: 'Pastor Moses Z. Makor, General Overseer of Christ Vision Ministries, is a dedicated and inspiring leader with a passion for guiding his congregation in faith and spiritual growth.' },
  { name: 'Evelyn Makor', honorific: 'Mother', role: 'Mother of the Church', group: 'overseer', location: 'Massachusetts, USA', order: 2,
    bio: 'Evelyn Makor, affectionately known as Mother Evelyn, is a nurturing presence in the church who offers support and care to every member.' },
  { name: 'S. Melvin Waplo', honorific: 'Apostle', role: 'Pastor, Liberia', group: 'pastor', location: 'Liberia, West Africa', order: 3, bio: '' },
  { name: 'Augustine F. Hallie', honorific: 'Pst.', role: 'Pastor, Liberia', group: 'pastor', location: 'Liberia, West Africa', order: 4, bio: '' },
  { name: 'Prince Gweh', honorific: 'Bro.', role: 'Coordinator, Men Ministry', group: 'coordinator', ministrySlug: 'men-ministry', order: 10, bio: '' },
  { name: 'Sarah Darkoma', honorific: 'Sis.', role: 'Coordinator, Women Ministry', group: 'coordinator', ministrySlug: 'women-ministry', order: 11, bio: '' },
  { name: 'Vanessa Gweh', honorific: 'Sis.', role: 'Coordinator, Children’s Ministry', group: 'coordinator', ministrySlug: 'childrens-ministry', order: 12, bio: '' },
  { name: 'Suah Darkoma', honorific: 'Sis.', role: 'Coordinator, Children’s Ministry', group: 'coordinator', ministrySlug: 'childrens-ministry', order: 13, bio: '' },
  { name: 'Beauty Konie-Zagabe', honorific: 'Sis.', role: 'Coordinator, Praise Dance Ministry', group: 'coordinator', ministrySlug: 'praise-dance-ministry', order: 14, bio: '' },
  { name: 'Agnes Dao', honorific: 'Sis.', role: 'Coordinator, Usher Ministry', group: 'coordinator', ministrySlug: 'usher-ministry', order: 15, bio: '' },
].map((l) => ({ ...l, status: 'published', confirmed: true }));

const s = (key, order, fields, confirmed = true) => ({ key, order, confirmed, visible: true, ...fields });

export const pages = [
  {
    // Section keys match the approved homepage design. Headings use "\n" for line
    // breaks and *asterisks* for the gold/purple italic emphasis.
    slug: 'home', title: 'Home', h1: 'Raising Kingdom Leaders, Transforming Nations',
    seo: { title: 'Christ Vision Ministries – Church in Cherry Valley, MA', description: 'A welcoming Christian church in Cherry Valley, MA, with a branch in Liberia. Join us Sunday for worship, the Word and community. Watch live online.', canonicalPath: P.home },
    sections: [
      s('hero', 1, {
        eyebrow: 'Christ Vision Ministries Global · Est. 2015',
        heading: 'Raising Kingdom\nLeaders,\n*Transforming Nations*',
        body: 'We exist to win the lost to the salvation of Christ through the teaching of His Word.',
        ctas: [{ label: 'Explore Our Ministry', href: P.ministries }],
      }),
      s('about', 2, {
        eyebrow: 'About the Ministry',
        heading: 'Transforming lives through *faith, service, and vision.*',
        body: 'Christ Vision Ministries Global is a Christian church in Cherry Valley, Massachusetts, with a branch in Liberia, West Africa. We are a family of believers committed to worship, discipleship and serving people in need, both in our local community and around the world.\n\nWhoever you are and wherever you are on your journey, there’s a place for you here. Come as you are.',
        items: [
          { title: 'Est. 2015', subtitle: 'Founded' },
          { title: 'Massachusetts', subtitle: 'United States' },
          { title: 'Liberia', subtitle: 'West Africa' },
        ],
        ctas: [{ label: 'Read more about us', href: P.about }],
      }),
      s('mission-vision', 3, {
        eyebrow: 'Mission & Vision',
        items: [
          { title: 'Our Vision', subtitle: 'Matthew 28:18–20', body: 'We exist to win the lost to the salvation of Christ through the teaching of His Word, and *to minister to the needy with the love of God,* as Christ has commanded us.' },
          { title: 'Our Mission', subtitle: 'Matthew 25:34–40', body: 'We devote ourselves to the love of mankind and to serving the needy and under-privileged in our communities and the wider society. *We commit ourselves to teaching the Word of God for Christian discipleship.*' },
        ],
      }),
      s('ministries', 4, { eyebrow: 'Our Ministries', heading: 'Many gifts, *one body.*', body: 'Eight ministries serve the life of the church — each a place to belong, grow and serve.' }),
      s('global', 5, { eyebrow: 'Global Presence', heading: 'One family, *two shores.*', body: 'Join us in worship and fellowship, whether you’re in Liberia or Massachusetts – we are a global family united in faith.' }),
      s('leadership', 6, { eyebrow: 'Leadership' }),
      s('vem', 7, {
        eyebrow: 'Vision Education Mission · An arm of CVM',
        heading: '“We will work to provide *free, quality education* to the most vulnerable and needy children of humanity, in places around the world.”',
        body: 'The Vision Education Mission (VEM) exists as an arm of CVM, to fulfill the mission of the church.',
        ctas: [{ label: 'Support VEM', href: P.donate }, { label: 'Learn more', href: P.visionEducationMission }],
        items: [{ title: 'Learning' }, { title: 'Teaching' }, { title: 'Community' }],
      }),
      s('worship', 8, { eyebrow: 'Worship & Events', heading: 'Gather *with us.*' }),
      s('contact', 9, { eyebrow: 'Prayer & Contact', heading: 'Bring your *prayer* to us.', body: 'Share a prayer request or send us a message. Our pastoral team will receive it with care.' }),
    ],
  },
  {
    slug: 'about', title: 'About Us', h1: 'About Christ Vision Ministries',
    seo: { title: 'About Us – Our Vision, Mission & Beliefs | Christ Vision Ministries', description: 'Learn what Christ Vision Ministries believes: our vision from Matthew 28, our mission to serve the needy, and our WE LAST core values.', canonicalPath: P.about },
    sections: [
      s('intro', 1, { body: 'Christ Vision Ministries (CVM) is a Christian church in Cherry Valley, Massachusetts, with a branch in Liberia, West Africa. We are a family of believers committed to worship, discipleship and serving people in need, both in our local community and around the world.' }),
      s('purpose', 2, { heading: 'Our purpose', body: 'CVM exists to establish and maintain a place of worship in the Christian faith and tradition. Together with our members, we hold spiritual, educational, cultural, social and recreational activities that strengthen our faith, support our members’ commitment to Christ and serve our community.' }),
      s('become-member', 3, {
        heading: 'Become a member',
        body: 'Experience the transforming power of faith. Join us for a warm welcome, inspiring sermons and a sense of community like no other. Come as you are, visit us this Sunday and let your spiritual journey begin.',
        ctas: [{ label: 'Get in touch', href: P.contact }],
      }),
    ],
  },
  {
    slug: 'vision-mission', title: 'Our Vision & Mission', h1: 'Our Vision & Mission',
    seo: { title: 'Our Vision, Mission & Core Values | Christ Vision Ministries', description: 'Our vision from Matthew 28:18–20, our mission from Matthew 25:34–40 and our WE LAST core values.', canonicalPath: P.visionMission },
    sections: [
      s('vision', 1, { heading: 'Our vision', scripture: 'Matthew 28:18–20', body: 'We exist to win the lost to the salvation of Christ through the teaching of His Word, and to minister to the needy with the love of God, as Christ has commanded us.' }),
      s('mission', 2, { heading: 'Our mission', scripture: 'Matthew 25:34–40', body: 'We devote ourselves to the love of mankind and to serving the needy and under-privileged in our communities and the wider society. We commit ourselves to teaching the Word of God for Christian discipleship.' }),
      s('values', 3, {
        heading: 'Our core values: WE LAST',
        items: [
          { title: 'Worship', body: 'We worship God the Father, the Son and the Holy Spirit.' },
          { title: 'Excellence', body: 'Excellence in our service to God is a hallmark of CVM.' },
          { title: 'Love', body: 'Love is who we are. We exist to love all mankind.' },
          { title: 'Accountability', body: 'We hold ourselves accountable in every service we provide.' },
          { title: 'Salvation', body: 'The salvation of all mankind through Christ is our commission.' },
          { title: 'Trust', body: 'Trust and truthfulness are at the heart of all we do.' },
        ],
      }),
    ],
  },
  {
    slug: 'vision-education-mission', title: 'Vision Education Mission', h1: 'Vision Education Mission (VEM)',
    seo: { title: 'Vision Education Mission (VEM) | Christ Vision Ministries', description: 'Free, quality education for the most vulnerable and needy children around the world, including in Liberia.', canonicalPath: P.visionEducationMission },
    sections: [
      s('intro', 1, { scripture: 'Matthew 25:34–40', body: 'VEM is the education arm of CVM. Guided by Matthew 25:34–40, it works to provide free, quality education to the most vulnerable and needy children in places around the world.' }),
      s('programs', 2, { heading: 'Our work', body: '' }, false),
    ],
  },
  {
    slug: 'liberia-branch', title: 'Liberia Branch', h1: 'Christ Vision Ministries – Liberia Branch',
    seo: { title: 'Liberia Branch – Christ Vision Ministries West Africa', description: 'Christ Vision Ministries in Liberia, West Africa, led by Apostle S. Melvin Waplo and Pastor Augustine F. Hallie. Send a prayer request today.', canonicalPath: P.liberiaBranch },
    sections: [
      s('intro', 1, { body: 'Christ Vision Ministries is one church family on two continents. Our Liberia branch carries the same vision as our Massachusetts congregation: winning the lost, teaching the Word and serving the needy. Through the Vision Education Mission, we work toward free, quality education for vulnerable children.' }),
      s('overseers', 2, {
        heading: 'Meet our General Overseer and Mother',
        body: 'Pastor Moses Z. Makor, General Overseer of Christ Vision Ministries, is a dedicated and inspiring leader with a passion for guiding his congregation in faith and spiritual growth.\n\nHis wife, Evelyn Makor, affectionately known as Mother Evelyn, is a nurturing presence in the church who offers support and care to every member. Together, they are committed to building a loving and vibrant church community.',
      }),
      s('address', 3, { heading: 'Liberia church address', body: '' }, false),
    ],
  },
  { slug: 'leadership', title: 'Our Pastors & Leadership', h1: 'Our Pastors & Leadership',
    seo: { title: 'Our Pastors & Leadership | Christ Vision Ministries', description: 'Meet the pastors and ministry leaders of Christ Vision Ministries, led by General Overseer Pastor Moses Z. Makor and Mother Evelyn Makor.', canonicalPath: P.leadership },
    sections: [s('intro', 1, { body: 'Christ Vision Ministries is led by servant leaders who love God and love people. Meet the team that shepherds our church in Massachusetts and Liberia.' })] },
  { slug: 'ministries', title: 'Our Ministries', h1: 'Our Ministries',
    seo: { title: 'Our Ministries – Get Involved | Christ Vision Ministries, Cherry Valley MA', description: 'Find your place at Christ Vision Ministries: children’s, men’s, women’s, music, praise dance, media, usher and evangelism ministries.', canonicalPath: P.ministries },
    sections: [s('intro', 1, { body: 'God has given every believer gifts to serve His church. At Christ Vision Ministries, there’s a place for children, men, women, musicians, dancers, greeters and anyone with a heart to share the gospel. Find the ministry that fits you and get involved.' })] },
  {
    slug: 'worship-and-praise', title: 'Worship & Praise', h1: 'Worship & Praise',
    seo: { title: 'Worship & Praise – Music and Praise Dance | Christ Vision Ministries', description: 'Lead worship with the Music Ministry or the Praise Dance Ministry at Christ Vision Ministries in Cherry Valley, MA.', canonicalPath: P.worshipAndPraise },
    // Hub copy was not supplied; the page lists the Music and Praise Dance ministries until an intro is approved.
    sections: [s('intro', 1, { body: '' }, false)],
  },
  { slug: 'contact', title: 'Contact Us', h1: 'Contact Christ Vision Ministries',
    seo: { title: 'Contact & Directions | Christ Vision Ministries, Cherry Valley MA', description: 'Visit Christ Vision Ministries at 231 Main Street, Cherry Valley, MA 01611. Call 508-455-5352 or email info@christvisionministries.org.', canonicalPath: P.contact },
    sections: [s('intro', 1, { heading: 'We’d love to hear from you', body: 'Whether you’re planning your first visit, need prayer or want to join a ministry, reach out. Someone from our church family will get back to you.' })] },
  { slug: 'prayer-requests', title: 'Prayer Requests', h1: 'Drop a Prayer Request',
    seo: { title: 'Prayer Requests | Christ Vision Ministries', description: 'Share a prayer request with Christ Vision Ministries. Requests are kept private and shared only with our prayer team.', canonicalPath: P.prayerRequests },
    sections: [s('intro', 1, { body: 'We’d love to pray with you. Fill out the form below so we can learn about you and your needs.' })] },
].map((p) => ({ ...p, status: 'published' }));
