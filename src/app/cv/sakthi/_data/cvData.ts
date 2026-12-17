import type { CVData } from "@/lib/types";

export const cvData: CVData = {
  name: "Sakthi Buddha",
  title: "Senior QA Engineer",
  email: "sakthibuddha8@gmail.com",
  phone: "+44 7379 87 67 46",
  location: "London, UK",
  linkedin: "linkedin.com/in/sakthiuk",
  summary:
    "Senior <strong>Software Quality Assurance</strong> professional with <strong>9+ years</strong> of experience ensuring quality delivery across complex applications. Expert in <strong>functional, API, cross-browser, mobile, and UAT testing</strong>, with a strong focus on <strong>test strategy, traceability, and release excellence</strong> in Agile environments.",
  skills: [
    { name: "Management", items: "Azure DevOps (ADO), HP ALM, Zephyr, JIRA, Confluence" },
    {
      name: "Technical",
      items: "Postman (API), Kibana (Log Analysis), SQL, Selenium (Java), GitHub",
    },
    { name: "Systems", items: "Guidewire (Policy/Claim/Billing), IBM iSeries, Mainframe" },
    { name: "Testing", items: "E2E, UAT, API, Mobile (iOS/Android), Cross-Browser, Regression" },
    { name: "Methodologies", items: "Agile/Scrum, Release Management, QA Coordination" },
  ],
  experience: [
    {
      role: "Senior Test Engineer",
      company: "Qualitest - UK",
      client: "The White Company",
      dates: "March 2025 - Present",
      bulletPoints: [
        "Delivered high-quality testing across multiple major releases, contributing to stable deployments and significantly reduced post-release defects.",
        "Owned validation of critical business journeys, ensuring alignment with business requirements and user expectations.",
        "Designed and maintained clear, structured test cases covering functional, negative, boundary, and exception scenarios.",
        "Conducted <strong>API testing using Postman</strong> and analyzed logs using <strong>Kibana</strong> to validate backend processing and troubleshoot issues.",
        "Maintained requirement traceability to ensure complete coverage from requirements through test execution and regression.",
        "Collaborated closely with Business Analysts, Product Owners, and development teams to clarify scope, risks, and acceptance criteria early.",
        "Actively contributed to sprint ceremonies, refinement sessions, and demos, providing risk assessments and testing insights.",
      ],
    },
    {
      role: "Senior QA Analyst (Contract)",
      company: "Qualitest - UK",
      client: "AGS Insurance",
      dates: "January 2023 - September 2023",
      bulletPoints: [
        "Created comprehensive test plans and meticulously designed test cases utilizing <strong>Azure DevOps</strong>, ensuring systematic and thorough test coverage.",
        "Conducted rigorous system testing of insurance motor claims products on the <strong>IBM iServer</strong>, effectively identifying and reporting defects to enhance product quality.",
        "Skillfully used <strong>SQL</strong> to modify and manipulate test data, enhancing the accuracy and relevance of testing scenarios.",
        "Played a pivotal role in the e-Claims team, specializing in total loss products, ensuring the seamless functionality of critical insurance processes.",
        "Successfully performed regression testing to validate product enhancements and changes, maintaining a high level of reliability throughout iterative development cycles.",
      ],
    },
    {
      role: "UAT Test Analyst (Contract)",
      company: "Qualitest - UK",
      client: "NatWest Bank",
      dates: "July 2022 - December 2022",
      bulletPoints: [
        "Analyzed business requirements and prepared detailed test plans and test cases for <strong>UAT</strong>.",
        "Executed test cases in the Banking web application and reviewed results to ensure compliance with financial standards.",
        "Demonstrated tested features to Product Owners and supported sign-off activities, ensuring feature readiness for production.",
        "Ensured system defects were adequately reported, documented, tracked, fixed, and retested.",
      ],
    },
    {
      role: "Release Analyst",
      company: "Qualitest - UK",
      client: "Canada Life",
      dates: "December 2021 - February 2022",
      bulletPoints: [
        "Supported technical release management of digital change for safe and effective delivery.",
        "Collated scheduling requirements and build plans / Schedules of Events, including relevant backout strategies for each assigned release.",
        "Operated <strong>quality gate</strong> processes and escalated release risks and non-compliance issues.",
        "Contributed to continuous improvement of release management frameworks.",
      ],
    },
    {
      role: "QA Engineer and Coordinator",
      company: "Expleo Group - Belgium",
      client: "P&V Insurance Belgium",
      dates: "September 2015 - June 2021",
      bulletPoints: [
        "Promoted to QA Onsite Coordinator, <strong>directing an offshore team of 5</strong> to support multiple successful product releases across Mobility and Commercial projects.",
        "Managed the <strong>Requirement Traceability Matrix (RTM)</strong> and defect prioritization for third-party insurance coverage using JIRA and HP ALM.",
        "Performed deep-dive functional and integration testing for <strong>Guidewire Policy, Claim, and Billing Centers</strong>, resolving complex application issues.",
        "Designed and maintained test scripts using <strong>Zephyr</strong> and automated test cases using <strong>Selenium</strong> with Eclipse IDE.",
        "Debugged code and located root causes using <strong>Kibana</strong>, reviewing configuration files and logs to identify functional issues.",
        "Developed functional checklists for each release and supported business users in executing test cases within the Guidewire environment.",
        "Collaborated with Product Owners and BAs to maintain quality assurance thresholds based on best-practice processes.",
        "Played a key role in Agile/Scrum teams, participating in sprint planning, stand-ups, and retrospectives while administering Kanban boards.",
        "Partnered with DevOps and Infrastructure teams to clarify design specifications and resolve critical software defects.",
        "Specialized in mobile testing across Windows, Android, and iOS devices for mobility-focused insurance products.",
        "Accomplishment: Documented and resolved pricing issues which led to the prevention of erroneous charges.",
        "Accomplishment: Collaborated with a cross-functional team of 23 in the successful development and delivery of PV Insurance.",
      ],
    },
    {
      role: "Software Quality Assurance Engineer",
      company: "Expleo Group - India",
      client: "Hiscox Insurance UK",
      dates: "June 2016 - April 2018",
      bulletPoints: [
        "Engineered and executed <strong>Selenium</strong> automation scripts for Legacy mainframe and front-end applications, improving regression testing efficiency.",
        "Developed cohesive test plans and scripts for IDIT Insurance projects, ensuring alignment with complex business requirements.",
        "Maintained high testing velocity in <strong>2-week Agile sprints</strong>, delivering production-ready corrections and feature enhancements.",
        "Completed in-depth usability and mobile testing across Windows, Android, and iOS devices for UK-based insurance products.",
        "Tracked, prioritized, and organized defects with JIRA and HP ALM, collaborating with developers to facilitate timely resolutions.",
        "Authored accurate test documentation, scripts, and procedures for automated software maintenance.",
      ],
    },
    {
      role: "Software Quality Assurance Tester",
      company: "Expleo Group - India",
      client: "Tesco Insurance UK",
      dates: "September 2015 - May 2016",
      bulletPoints: [
        "Collaborated with end-users and development teams to reproduce, investigate, and debug in-house applications.",
        "Utilized <strong>Quality Center (HP ALM)</strong> to report, track, and monitor defects, including System and UAT issues.",
        "Interacted with developers and customer service teams to clarify design specifications and address defect resolutions.",
        "Created and executed automated software test plans and scripts to identify and document critical system issues.",
        "Authored and maintained well-organized manual test cases for the entire testing team, ensuring efficient execution.",
      ],
    },
  ],
  education: [
    {
      degree: "B.E Electrical, Electronics & Communications Engineering",
      institution: "Anna University",
      location: "Chennai, India",
      details: "Graduated with First Class Honors",
    },
  ],
  certifications: [
    { name: "Vskills DevOps", date: "June 2020" },
    { name: "Vskills Selenium", date: "February 2019" },
    { name: "Agile Extension, ISTQB", date: "July 2018" },
    { name: "ISTQB Foundation", date: "March 2016" },
  ],
  coverLetter: `Dear Hiring Team,

I am writing to express my strong interest in the <strong>Senior Quality Assurance Engineer</strong> position within <strong>Hudl</strong>. With over <strong>9 years of experience</strong> in software quality assurance, I have a proven track record of driving <strong>product quality and delivery speed</strong> by implementing <strong>risk-based strategies</strong> and fostering a culture of <strong>Early Involvement</strong>.

In my most recent role at <strong>Qualitest (UK)</strong>, serving The White Company, I have acted as the <strong>Quality Point of Contact</strong> within cross-functional squads. I collaborate daily with Engineering, Product, and Design teams to ensure that our testing approach directly reflects <strong>real-world user workflows</strong>. My focus is on elevating quality standards by identifying risks early.

I am particularly drawn to your mission of empowering athletes to achieve peak performance. I am a firm believer that QA is about more than finding bugs; it is about challenging and supporting teams to incorporate best practices into everything they do. Whether it’s a web dashboard or a wearable device, I ensure every interaction is reliable, intuitive, and high-performing.

Living in London, I am fully available for local collaboration and am excited about the possibility of joining your team to help build the next generation of athlete performance tools.

Thank you for your time and consideration. I look forward to the opportunity to discuss how my <strong>quality-first mindset</strong> and technical background can contribute to your team's success.

Sincerely,

Sakthi Buddha`,
  other: {
    label: "<strong>Right to Work</strong>",
    value: "No sponsorship required - Spouse visa with full working rights",
  },
};
