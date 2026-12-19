/**
 * Questions a family can ask a nursing home about backup power. Each one is tied to the CMS rule it comes from.
 * Source for every "CMS requires" line: CMS State Operations Manual, Appendix Z (Emergency Preparedness), Rev. 204,
 * issued 04-16-21: tag E-0015 on PDF pages 32-33, tag E-0041 on PDF pages 97-101. Read Dec 18, 2026.
 * For nursing homes the rules are 42 CFR 483.73(b)(1) (E-0015) and 483.73(e) (E-0041).
 */
export const APPENDIX_Z_URL = "https://www.cms.gov/Regulations-and-Guidance/Guidance/Manuals/downloads/som107ap_z_emergprep.pdf";
export const APPENDIX_Z_NAME = "CMS State Operations Manual, Appendix Z: Emergency Preparedness (Rev. 204, April 2021)";

export type BackupQuestion = {
  id: string;
  ask: string;
  /** What CMS requires, in plain words. */
  rule: string;
  /** "E0041" or "E0015" (the tag as it appears in the CMS citation file). */
  tag: "E0041" | "E0015";
  /** The section of the rule, as printed in Appendix Z. */
  section: string;
};

export const BACKUP_QUESTIONS: BackupQuestion[] = [
  {
    id: "generator",
    ask: "Do you have a generator on site? If not, what is your plan to keep the power on?",
    rule: "A home has to put emergency and standby power in place that matches its own emergency plan. CMS lets each home decide, from its own risk check, what kind of backup power it needs. If a home decides it does not need a permanent generator, CMS says it still has to meet the existing emergency power rules in its building and fire safety requirements.",
    tag: "E0041",
    section: "§483.73(e)",
  },
  {
    id: "testing",
    ask: "When was the generator last tested and serviced? Can I see the test records?",
    rule: "A home with a generator has to inspect, test and maintain it the way the national standard for emergency power (NFPA 110) says.",
    tag: "E0041",
    section: "§483.73(e)(2)",
  },
  {
    id: "fuel",
    ask: "What does the generator run on, and how long can it go? Who brings fuel in a storm if the roads are closed?",
    rule: "A home that keeps fuel on site for its generator must have a plan for how it will keep emergency power running during the emergency, unless it moves everyone out. CMS says that can mean fuel stored on site or a delivery plan, and the plan has to think about delays and about many places needing fuel at once.",
    tag: "E0041",
    section: "§483.73(e)(3)",
  },
  {
    id: "location",
    ask: "Where is the generator, and could flooding reach it? Was the building built or fixed up after 2016?",
    rule: "A generator in a new building, or in a building that was built or fixed up after November 15, 2016, has to be placed the way the fire safety and health care building codes say. CMS explains that the national standard for emergency power (NFPA 110) asks for generators to be placed to limit damage, such as from flooding.",
    tag: "E0041",
    section: "§483.73(e)(1)",
  },
  {
    id: "what-stays-on",
    ask: "When the power goes out, what stays on? Heat or cooling, lights, fire alarms, the fridge for food and medicine?",
    rule: "A home's plan has to cover the basic needs of staff and residents, including backup power to keep a safe temperature for residents and for the safe storage of food, medicine and supplies, plus emergency lighting, fire detection, fire extinguishing and alarm systems, and sewage and waste disposal.",
    tag: "E0015",
    section: "§483.73(b)(1)(ii)",
  },
  {
    id: "supplies",
    ask: "How much food, water, medicine and medical supplies do you keep on hand? Where are they stored?",
    rule: "A home's written plan has to cover food, water, and medical and pharmacy supplies for staff and residents, whether they stay or leave. CMS sets no number of hours or days, so each home chooses and should be able to tell you its own.",
    tag: "E0015",
    section: "§483.73(b)(1)(i)",
  },
  {
    id: "stay-or-go",
    ask: "If the power is out for days, would residents stay or be moved? Where would they go, and how would they get there?",
    rule: "When CMS checks a home's backup power, the review looks at the home's plans to stay in place and to move residents, and whether its power or other plans can keep things running while residents stay.",
    tag: "E0041",
    section: "Survey procedures",
  },
  {
    id: "update",
    ask: "When was your emergency plan last updated, and can I read it?",
    rule: "Nursing homes have to review and update their emergency policies and procedures every year. That includes the ones for food, water, supplies and backup energy. (The sentence is printed in the E-0015 text.)",
    tag: "E0015",
    section: "§483.73(b)",
  },
];
