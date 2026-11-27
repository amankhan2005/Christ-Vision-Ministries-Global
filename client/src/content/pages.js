/**
 * Page copy. Section keys on "home" match the approved homepage design.
 * Headings: "\n" = line break, *text* = the design's italic accent.
 * Sections whose copy is not yet supplied by the church (VEM programs, Liberia
 * address, Worship & Praise intro) are simply absent — add them here when ready.
 */
export const PAGES = {
  home: {
    title: "Home",
    h1: "Raising Kingdom Leaders, Transforming Nations",
    seo: {
      title: "Christ Vision Ministries – Church in Cherry Valley, MA",
      description: "A welcoming Christian church in Cherry Valley, MA, with a branch in Liberia. Join us Sunday for worship, the Word and community. Watch live online."
    },
    sections: [
      {
        key: "hero",
        eyebrow: "Christ Vision Ministries Global · Est. 2015",
        heading: "Raising Kingdom\nLeaders,\n*Transforming Nations*",
        body: "We exist to win the lost to the salvation of Christ through the teaching of His Word.",
        ctas: [
          {
            label: "Explore Our Ministry",
            href: "/ministries/"
          }
        ]
      },
      {
        key: "about",
        eyebrow: "About the Ministry",
        heading: "Transforming lives through *faith, service, and vision.*",
        body: "Christ Vision Ministries Global is a Christian church in Cherry Valley, Massachusetts, with a branch in Liberia, West Africa. We are a family of believers committed to worship, discipleship and serving people in need, both in our local community and around the world.\n\nWhoever you are and wherever you are on your journey, there’s a place for you here. Come as you are.",
        items: [
          {
            title: "Est. 2015",
            subtitle: "Founded"
          },
          {
            title: "Massachusetts",
            subtitle: "United States"
          },
          {
            title: "Liberia",
            subtitle: "West Africa"
          }
        ],
        ctas: [
          {
            label: "Read more about us",
            href: "/about/"
          }
        ]
      },
      {
        key: "mission-vision",
        eyebrow: "Mission & Vision",
        items: [
          {
            title: "Our Vision",
            subtitle: "Matthew 28:18–20",
            body: "To build a world transformed by spiritual integrity and empowered by the global spread of the Gospel — *where every life touched becomes a vessel for change.*"
          },
          {
            title: "Our Mission",
            subtitle: "Matthew 25:34–40",
            body: "To serve humanity with Christ-like compassion by providing support to the marginalized, while *empowering communities through faith-based outreach, education, and spiritual discipleship rooted in the Word of God.*"
          }
        ]
      },
      {
        key: "ministries",
        eyebrow: "Our Ministries",
        heading: "Many gifts, *one body.*",
        body: "Eight ministries serve the life of the church — each a place to belong, grow and serve."
      },
      {
        key: "global",
        eyebrow: "Global Presence",
        heading: "One family, *two shores.*",
        body: "Join us in worship and fellowship, whether you’re in Liberia or Massachusetts – we are a global family united in faith."
      },
      {
        key: "leadership",
        eyebrow: "Leadership"
      },
      {
        key: "vem",
        eyebrow: "Education That Changes Lives",
        title: "Vision Education Mission",
        heading: "“We will work to provide *free, quality education* to the most vulnerable and needy children of humanity, in places around the world.”",
        body: "The Vision Education Mission (VEM) exists as an arm of CVM, to fulfill the mission of the church.",
        ctas: [
          {
            label: "Support VEM",
            href: "/donate/"
          },
          {
            label: "Learn more",
            href: "/vision-education-mission/"
          }
        ],
        items: [
          {
            title: "Learning"
          },
          {
            title: "Teaching"
          },
          {
            title: "Community"
          }
        ]
      },
      {
        key: "worship",
        eyebrow: "Worship & Events",
        heading: "Gather *with us.*"
      },
      {
        key: "contact",
        eyebrow: "Prayer & Contact",
        heading: "Bring your *prayer* to us.",
        body: "Share a prayer request or send us a message. Our pastoral team will receive it with care."
      },
      {
        key: "supporters",
        heading: "Trusted by Organizations Committed to *Impact and Change*"
      }
    ]
  },
  about: {
    title: "About Us",
    h1: "About Christ Vision Ministries",
    seo: {
      title: "About Us – Our Vision, Mission & Beliefs | Christ Vision Ministries",
      description: "Learn what Christ Vision Ministries believes: our vision from Matthew 28, our mission to serve the needy, and our WE LAST core values."
    },
    sections: [
      {
        key: "intro",
        body: "Christ Vision Ministries (CVM) is a Christian church in Cherry Valley, Massachusetts, with a branch in Liberia, West Africa. We are a family of believers committed to worship, discipleship and serving people in need, both in our local community and around the world."
      },
      {
        key: "purpose",
        heading: "Our purpose",
        body: "CVM exists to establish and maintain a place of worship in the Christian faith and tradition. Together with our members, we hold spiritual, educational, cultural, social and recreational activities that strengthen our faith, support our members’ commitment to Christ and serve our community."
      },
      {
        key: "become-member",
        heading: "Become a member",
        body: "Experience the transforming power of faith. Join us for a warm welcome, inspiring sermons and a sense of community like no other. Come as you are, visit us this Sunday and let your spiritual journey begin.",
        ctas: [
          {
            label: "Get in touch",
            href: "/contact/"
          }
        ]
      }
    ]
  },
  "vision-mission": {
    title: "Our Vision & Mission",
    h1: "Our Vision & Mission",
    seo: {
      title: "Our Vision, Mission & Core Values | Christ Vision Ministries",
      description: "Our vision from Matthew 28:18–20, our mission from Matthew 25:34–40 and our WE LAST core values."
    },
    sections: [
      {
        key: "vision",
        heading: "Our vision",
        scripture: "Matthew 28:18–20",
        body: "To build a world transformed by spiritual integrity and empowered by the global spread of the Gospel — where every life touched becomes a vessel for change."
      },
      {
        key: "mission",
        heading: "Our mission",
        scripture: "Matthew 25:34–40",
        body: "To serve humanity with Christ-like compassion by providing support to the marginalized, while empowering communities through faith-based outreach, education, and spiritual discipleship rooted in the Word of God."
      },
      {
        key: "values",
        heading: "Our core values: WE LAST",
        items: [
          {
            title: "Worship",
            body: "We worship God the Father, the Son and the Holy Spirit."
          },
          {
            title: "Excellence",
            body: "Excellence in our service to God is a hallmark of CVM."
          },
          {
            title: "Love",
            body: "Love is who we are. We exist to love all mankind."
          },
          {
            title: "Accountability",
            body: "We hold ourselves accountable in every service we provide."
          },
          {
            title: "Salvation",
            body: "The salvation of all mankind through Christ is our commission."
          },
          {
            title: "Trust",
            body: "Trust and truthfulness are at the heart of all we do."
          }
        ]
      }
    ]
  },
  "vision-education-mission": {
    title: "Vision Education Mission",
    h1: "Vision Education Mission (VEM)",
    seo: {
      title: "Vision Education Mission (VEM) | Christ Vision Ministries",
      description: "Free, quality education for the most vulnerable and needy children around the world, including in Liberia."
    },
    sections: [
      {
        key: "intro",
        scripture: "Matthew 25:34–40",
        body: "VEM is the education arm of CVM. Guided by Matthew 25:34–40, it works to provide free, quality education to the most vulnerable and needy children in places around the world."
      }
    ]
  },
  "liberia-branch": {
    title: "Liberia Branch",
    h1: "Christ Vision Ministries – Liberia Branch",
    seo: {
      title: "Liberia Branch – Christ Vision Ministries West Africa",
      description: "Christ Vision Ministries in Liberia, West Africa, led by Apostle S. Melvin Waplo and Pastor Augustine F. Hallie. Send a prayer request today."
    },
    sections: [
      {
        key: "intro",
        body: "Christ Vision Ministries is one church family on two continents. Our Liberia branch carries the same vision as our Massachusetts congregation: winning the lost, teaching the Word and serving the needy. Through the Vision Education Mission, we work toward free, quality education for vulnerable children."
      },
      {
        key: "overseers",
        heading: "Meet our General Overseer and Mother",
        body: "Pastor Moses Z. Makor, General Overseer of Christ Vision Ministries, is a dedicated and inspiring leader with a passion for guiding his congregation in faith and spiritual growth.\n\nHis wife, Evelyn Makor, affectionately known as Mother Evelyn, is a nurturing presence in the church who offers support and care to every member. Together, they are committed to building a loving and vibrant church community."
      }
    ]
  },
  leadership: {
    title: "Our Pastors & Leadership",
    h1: "Our Pastors & Leadership",
    seo: {
      title: "Our Pastors & Leadership | Christ Vision Ministries",
      description: "Meet the pastors and ministry leaders of Christ Vision Ministries, led by General Overseer Pastor Moses Z. Makor and Mother Evelyn Makor."
    },
    sections: [
      {
        key: "intro",
        body: "Christ Vision Ministries is led by servant leaders who love God and love people. Meet the team that shepherds our church in Massachusetts and Liberia."
      }
    ]
  },
  ministries: {
    title: "Our Ministries",
    h1: "Our Ministries",
    seo: {
      title: "Our Ministries – Get Involved | Christ Vision Ministries, Cherry Valley MA",
      description: "Find your place at Christ Vision Ministries: children’s, men’s, women’s, music, praise dance, media, usher and evangelism ministries."
    },
    sections: [
      {
        key: "intro",
        body: "God has given every believer gifts to serve His church. At Christ Vision Ministries, there’s a place for children, men, women, musicians, dancers, greeters and anyone with a heart to share the gospel. Find the ministry that fits you and get involved."
      }
    ]
  },
  "worship-and-praise": {
    title: "Worship & Praise",
    h1: "Worship & Praise",
    seo: {
      title: "Worship & Praise – Music and Praise Dance | Christ Vision Ministries",
      description: "Lead worship with the Music Ministry or the Praise Dance Ministry at Christ Vision Ministries in Cherry Valley, MA."
    },
    sections: []
  },
  contact: {
    title: "Contact Us",
    h1: "Contact Christ Vision Ministries",
    seo: {
      title: "Contact & Directions | Christ Vision Ministries, Cherry Valley MA",
      description: "Visit Christ Vision Ministries at 231 Main Street, Cherry Valley, MA 01611. Call 508-455-5352 or email info@christvisionministries.org."
    },
    sections: [
      {
        key: "intro",
        heading: "We’d love to hear from you",
        body: "Whether you’re planning your first visit, need prayer or want to join a ministry, reach out. Someone from our church family will get back to you."
      }
    ]
  },
  "prayer-requests": {
    title: "Prayer Requests",
    h1: "Drop a Prayer Request",
    seo: {
      title: "Prayer Requests | Christ Vision Ministries",
      description: "Share a prayer request with Christ Vision Ministries. Requests are kept private and shared only with our prayer team."
    },
    sections: [
      {
        key: "intro",
        body: "We’d love to pray with you. Fill out the form below so we can learn about you and your needs."
      }
    ]
  }
};

export function page(slug) {
  const p = PAGES[slug] || { sections: [] };
  return { page: p, sec: (key) => p.sections.find((s) => s.key === key) || {} };
}
