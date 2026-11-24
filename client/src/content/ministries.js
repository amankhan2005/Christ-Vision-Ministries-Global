/**
 * The eight ministries, in the approved design's order. Each page lives at /<slug>/.
 *
 * Editing rules
 *  - body: page copy. Empty = the page shows "More details coming soon".
 *    Women, Music and Media copy was written for the site on request (24 Nov 2026): original,
 *    faith-centered text with no invented events, schedules, statistics or names.
 *    Formatting: blank line = paragraph; "## " = subheading; "> " = scripture quote;
 *    "- " = list item; *text* = italic accent.
 *  - homeBlurb: one line on the homepage index. These come from the approved design and are
 *    DRAFT copy (homeBlurbIsDraft: true) until the church confirms them.
 *  - coordinators / schedule: only confirmed facts. Leave '' / [] when unknown.
 *  - photo: a key from ./photos.js.
 */
export const MINISTRIES = [
  {
    slug: "evangelism",
    name: "Evangelism",
    group: "",
    tagline: "Sharing the hope of Christ in our community",
    summary: "Join the Evangelism Team and share Christ’s love in Cherry Valley, Worcester County and beyond.",
    homeBlurb: "Carrying the Gospel beyond our walls — winning the lost unto the salvation of Christ.",
    homeBlurbIsDraft: true,
    body: "Jesus told us to go and make disciples of all nations (Matthew 28:19). Our Evangelism Team takes that call into Cherry Valley, Worcester County and beyond, sharing the hope of Christ with people who need it most.\n\nWhen you join, you’ll:\n- Impact lives by bringing the good news to neighbors, friends and strangers\n- Grow spiritually as you learn to share your faith with confidence\n- Serve with a supportive team that prays, plans and goes out together\n\nIf you’re passionate about sharing Christ’s love, we’d love to have you.\n\nThrough the Vision Education Mission (VEM), CVM works to provide free, quality education for the most vulnerable and needy children around the world, including through our Liberia branch.",
    coordinators: [],
    schedule: "",
    location: "",
    photo: "ministry-evangelism",
    seo: {
      title: "Evangelism Ministry – Share the Gospel | Christ Vision Ministries",
      description: "Join the Evangelism Team at Christ Vision Ministries in Cherry Valley, MA. Share Christ’s love, reach your community and grow in faith."
    }
  },
  {
    slug: "music-ministry",
    name: "Music Ministry",
    group: "worship-and-praise",
    tagline: "Leading the church in praise and worship",
    summary: "Sing, play and lead worship. Singers and musicians welcome.",
    homeBlurb: "Leading the congregation in heartfelt praise and worship through uplifting music.",
    homeBlurbIsDraft: true,
    body: "Leading God’s people into His presence\n\nWorship is far more than a song before the sermon. It is the response of a grateful heart to who God is and what He has done. Music has a unique way of carrying the truth of God’s Word into our hearts and drawing a whole congregation together to lift one voice to Him.\n\n> “Serve the LORD with gladness: come before his presence with singing.” — Psalm 100:2\n\nThe Music Ministry of Christ Vision Ministries Global leads our church family in praise and worship. Singers, choir members and musicians offer their talents to God so that everyone who gathers — in person or online — is helped to worship Him in spirit and in truth (John 4:24).\n\n## Our purpose\nWe believe music is a gift from God, given back to Him in worship. Our purpose is to create an atmosphere where hearts are prepared to meet God, where His Word is sung as well as preached, and where the congregation is encouraged to participate rather than simply listen.\n\n## Our mission\nTo lead the congregation in heartfelt, Christ-centered praise and worship; to develop and steward the musical gifts God has placed in our church; and to let the word of Christ dwell in us richly through psalms, hymns and spiritual songs (Colossians 3:16).\n\n## Our vision\nA worshiping church that lifts up the name of Jesus with excellence and joy — raising worship leaders and musicians who serve with humility, unity and a heart for God’s presence.\n\n## Key ministry activities\n- *Leading praise and worship* — guiding the congregation in song during our services.\n- *The choir* — preparing hymns, anthems and songs of praise that strengthen the faith of the church.\n- *Musicians and instrumentalists* — using musical talents with skill and sensitivity to support worship.\n- *Spiritual preparation* — praying and reflecting on God’s Word together, because we prepare our hearts before we prepare our songs.\n- *Teamwork and rehearsal* — practicing faithfully and serving together as one team, so that worship flows with excellence.\n- *Growing new talent* — encouraging and mentoring those who are discovering their gifts in music and worship.\n\n## Join the worship team\nSingers and musicians of every level who love to worship are welcome. If God has placed a song in your heart or an instrument in your hands, we would love to hear from you.",
    coordinators: [],
    schedule: "",
    location: "",
    photo: "ministry-music",
    seo: {
      title: "Music Ministry – Praise & Worship | Christ Vision Ministries",
      description: "Sing, play and lead worship with the Music Ministry at Christ Vision Ministries in Cherry Valley, MA. Singers and musicians welcome."
    }
  },
  {
    slug: "praise-dance-ministry",
    name: "Praise Dance Ministry",
    shortName: "Praise Dance",
    group: "worship-and-praise",
    tagline: "Worshipping God through dance",
    summary: "Worship through dance. Practice Saturdays 11 am–2 pm in Cherry Valley, MA.",
    homeBlurb: "Worship expressed through movement, celebration and joy.",
    homeBlurbIsDraft: true,
    body: "God has given the body of Christ many talents to use in His worship. At CVM, we believe in the power of praise, and that we were created to worship our Creator at all times.\n\nLed by Sis. Beauty K. Zagabe, our praise dancers bring an excellent spirit and a deep passion for worship to every performance. New dancers are always welcome.\n\nThrough the Vision Education Mission (VEM), CVM works to provide free, quality education for the most vulnerable and needy children around the world, including through our Liberia branch.",
    coordinators: [
      "Sis. Beauty Konie-Zagabe"
    ],
    schedule: "Saturdays, 11:00 am – 2:00 pm",
    location: "231 Main Street, Cherry Valley, MA",
    photo: "ministry-praise-dance",
    seo: {
      title: "Praise Dance Ministry | Christ Vision Ministries, Cherry Valley MA",
      description: "Worship through dance with the Praise Dance Ministry at Christ Vision Ministries. Practice Saturdays 11 am–2 pm in Cherry Valley, MA."
    }
  },
  {
    slug: "childrens-ministry",
    name: "VisionKids",
    group: "",
    tagline: "Children’s Ministry · Our Future Leaders",
    summary: "A safe, fun children’s ministry helping kids grow in wisdom, faith and friendship.",
    homeBlurb: "VisionKids — helping children grow in their faith.",
    homeBlurbIsDraft: true,
    body: "God First: Learn with Us Today\n\nLessons focus on three things every child needs: wisdom, faith and friendship. We teach them through engaging Bible stories, interactive small groups and worship.\n\nWith age-appropriate lessons and caring leaders, every child enjoys a safe, fun and life-changing journey with God.\n\nThrough the Vision Education Mission (VEM), CVM works to provide free, quality education for the most vulnerable and needy children around the world, including through our Liberia branch.",
    coordinators: [
      "Sis. Vanessa Gweh",
      "Sis. Suah Darkoma"
    ],
    schedule: "",
    location: "",
    photo: "ministry-visionkids",
    seo: {
      title: "VisionKids Children’s Ministry | Christ Vision Ministries",
      description: "VisionKids, the children’s ministry of Christ Vision Ministries in Cherry Valley, MA, helps kids grow in wisdom, faith and friendship."
    }
  },
  {
    slug: "women-ministry",
    name: "Women Ministry",
    group: "",
    tagline: "Sisters growing together in faith and service",
    summary: "Christian sisters growing in faith, prayer and service together.",
    homeBlurb: "Fellowship, prayer and discipleship among the women of CVM.",
    homeBlurbIsDraft: true,
    body: "Women of faith, growing together\n\nFrom the first pages of the Gospel, women have stood at the heart of God’s work. Women followed and supported Jesus throughout His ministry, Mary Magdalene was the first to carry the news of the empty tomb (John 20:18), Lydia opened her home to the early church (Acts 16:14–15), and Priscilla helped teach the way of God more accurately (Acts 18:26). The Kingdom of God has always been built with the faith, prayers, gifts and leadership of women.\n\nThe Women Ministry of Christ Vision Ministries Global exists to honor that calling today. We are a sisterhood of faith — women of every age and season of life who want to know God more deeply, love one another well and serve the world around us with the love of Christ.\n\n## Our purpose\nWe gather so that no woman has to walk her journey of faith alone. Life brings seasons of joy and seasons of struggle — marriage and singleness, motherhood and caregiving, work, loss, healing and new beginnings. In every season, we want each woman to find a place where she is known, prayed for and encouraged to keep growing in Christ.\n\n## Our mission\nTo help every woman grow in her relationship with Jesus Christ, discover and use her God-given gifts, and encourage others through prayer, fellowship and faithful service in the church and in the community.\n\n## Our vision\nA community of women rooted in God’s Word, strong in prayer and ready to lead — raising Kingdom leaders in our homes, our church and our communities, in Massachusetts, in Liberia and wherever God sends us.\n\n## Key focus areas\n- *Spiritual growth* — studying the Scriptures together and applying God’s Word to everyday life.\n- *Prayer* — praying for one another, for our families, for our church and for the nations.\n- *Fellowship* — building genuine friendships across generations, cultures and backgrounds.\n- *Encouragement and care* — bearing one another’s burdens (Galatians 6:2) and standing with sisters in times of need.\n- *Leadership* — following the example of Titus 2:3–5, as women of faith mentor and strengthen the next generation.\n- *Faith in every season* — trusting God through change, challenge and celebration, and sharing what He has done.\n\n## A word of welcome\nWhether you are new to faith or have walked with God for many years, there is a seat for you at our table. Come as you are, bring your questions and your gifts, and let us grow together into the women God has called us to be. We would love to hear from you.",
    coordinators: [
      "Sis. Sarah Darkoma"
    ],
    schedule: "",
    location: "",
    photo: "ministry-women",
    seo: {
      title: "Women’s Ministry | Christ Vision Ministries, Cherry Valley MA",
      description: "Join the Women Ministry at Christ Vision Ministries: Christian sisters growing in faith, prayer and service together in Cherry Valley, MA."
    }
  },
  {
    slug: "men-ministry",
    name: "Men Ministry",
    group: "",
    tagline: "Fellowship and the Word at Brunch 4 Brothers",
    summary: "Christian men’s fellowship. Join Brunch 4 Brothers (B4B), our quarterly gathering for fellowship and Bible teaching.",
    homeBlurb: "Brotherhood, accountability and servant leadership.",
    homeBlurbIsDraft: true,
    body: "Brothers, you’re invited to B4B (Brunch 4 Brothers), the Men Ministry’s quarterly gathering. Over a shared meal, we fellowship, encourage one another and study the Word of God together.\n\nOur calling doesn’t stop at the church door. The Men Ministry also reaches out to brothers in underserved areas, offering friendship, mentorship and the hope of Christ.\n\nThrough the Vision Education Mission (VEM), CVM works to provide free, quality education for the most vulnerable and needy children around the world, including through our Liberia branch.",
    coordinators: [
      "Bro. Prince Gweh"
    ],
    schedule: "",
    location: "",
    photo: "ministry-men",
    seo: {
      title: "Men’s Ministry & Brunch 4 Brothers | Christ Vision Ministries",
      description: "Christian men’s fellowship in Cherry Valley, MA. Join Brunch 4 Brothers (B4B), our quarterly gathering for fellowship and Bible teaching."
    }
  },
  {
    slug: "media-ministry",
    name: "Media Ministry",
    group: "",
    tagline: "Bringing our services to you online",
    summary: "The team behind our sound, video and live stream.",
    homeBlurb: "Bringing services and teaching to all who worship with us online.",
    homeBlurbIsDraft: true,
    body: "Carrying the Word beyond our walls\n\nThe Gospel was always meant to travel. Jesus sent His disciples with a clear commission:\n\n> “Go ye into all the world, and preach the gospel to every creature.” — Mark 16:15\n\nToday, cameras, microphones, livestreams and screens are among the tools God uses to carry His message farther than any building could hold. The Media Ministry of Christ Vision Ministries Global serves behind the scenes so that the Word preached in our services can reach people wherever they are — at home, in the hospital, on the road, or across the ocean with our church family in Liberia.\n\n## Our purpose\nEvery sermon, song and testimony is an opportunity for someone to encounter Jesus. Our purpose is to capture and share those moments with clarity and care, so that distance, illness or circumstance never has to keep anyone from worshiping with us and hearing the Word of God.\n\n## Our mission\nTo use media and technology with excellence and integrity to support our worship services, share the Gospel online, and connect people near and far with the life and message of Christ Vision Ministries Global.\n\n## Our vision\nA church whose message reaches the nations — where faithful, creative and well-equipped media servants help raise Kingdom leaders and transform lives far beyond our own congregation.\n\n## Key ministry activities\n- *Livestreaming* — broadcasting our services live on BoxCast so that everyone can worship with us in real time.\n- *Video production* — recording and sharing sermons and services on our YouTube channel for viewers to watch at any time.\n- *Photography* — capturing moments of worship, fellowship and service with care and respect for the people in them.\n- *Sound and presentation* — supporting each service with clear sound, song lyrics and Scripture on screen.\n- *Digital communication* — sharing church news, announcements and encouragement through our website and online channels.\n- *Online outreach* — welcoming those who join us online and helping them take their next step of faith and fellowship.\n\n## Serve with us\nWhether you enjoy cameras, sound, design, writing or simply helping things run smoothly, there is a place for you on the Media team. You don’t need to be an expert — a willing heart and a desire to learn are what matter most.",
    coordinators: [],
    schedule: "",
    location: "",
    photo: "ministry-media",
    seo: {
      title: "Media Ministry & Live Stream | Christ Vision Ministries",
      description: "Watch Christ Vision Ministries services live online. Join the Media Ministry team behind our sound, video and live stream."
    }
  },
  {
    slug: "usher-ministry",
    name: "Usher Ministry",
    group: "",
    tagline: "The first warm welcome at every service",
    summary: "Our ushers greet every guest with a smile and a warm welcome.",
    homeBlurb: "The first welcome at every gathering, serving with order and grace.",
    homeBlurbIsDraft: true,
    body: "Ushers are the first face of the church at every service, and they’re key to the hospitality of God’s house. At CVM, our ushers will welcome you with a great smile, a warm hug and the love of God Almighty.\n\nWe believe everybody is someone very special in God. You are welcome in the family of Christ. Welcome!\n\nThrough the Vision Education Mission (VEM), CVM works to provide free, quality education for the most vulnerable and needy children around the world, including through our Liberia branch.",
    coordinators: [
      "Sis. Agnes Dao"
    ],
    schedule: "",
    location: "",
    photo: "ministry-usher",
    seo: {
      title: "Usher Ministry – A Warm Welcome | Christ Vision Ministries",
      description: "The Usher Ministry at Christ Vision Ministries greets every guest with a smile and a warm welcome. Join our hospitality team."
    }
  }
];

export const ministryBySlug = (slug) => MINISTRIES.find((m) => m.slug === slug) || null;
