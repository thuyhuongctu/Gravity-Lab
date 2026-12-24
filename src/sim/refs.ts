/** The app's reference list (APA 7), shared by the on-screen list and the exported results draft. */
export type Ref = {
  id: string;
  parts: Array<{ text: string; em?: boolean }>;
};

export const REFS: Ref[] = [
  {
    id: "anderson-2003",
    parts: [
      {
        text: "Anderson, J. E., & van Wincoop, E. (2003). Gravity with gravitas: A solution to the border puzzle. ",
      },
      { text: "American Economic Review, 93", em: true },
      { text: "(1), 170–192. https://doi.org/10.1257/000282803321455214" },
    ],
  },
  {
    id: "anderson-2016",
    parts: [
      {
        text: "Anderson, J. E., & Yotov, Y. V. (2016). Terms of trade and global efficiency effects of free trade agreements, 1990–2002. ",
      },
      { text: "Journal of International Economics, 99", em: true },
      { text: ", 279–298. https://doi.org/10.1016/j.jinteco.2015.10.006" },
    ],
  },
  {
    id: "arkolakis-2012",
    parts: [
      {
        text: "Arkolakis, C., Costinot, A., & Rodríguez-Clare, A. (2012). New trade models, same old gains? ",
      },
      { text: "American Economic Review, 102", em: true },
      { text: "(1), 94–130. https://doi.org/10.1257/aer.102.1.94" },
    ],
  },
  {
    id: "arrow-2013",
    parts: [
      {
        text: "Arrow, K., Cropper, M., Gollier, C., Groom, B., Heal, G., Newell, R., Nordhaus, W., Pindyck, R., Pizer, W., Portney, P., Sterner, T., Tol, R. S. J., & Weitzman, M. (2013). Determining benefits and costs for future generations. ",
      },
      { text: "Science, 341", em: true },
      { text: "(6144), 349–350. https://doi.org/10.1126/science.1235665" },
    ],
  },
  {
    id: "ashby-2003",
    parts: [
      { text: "Ashby, N. (2003). Relativity in the Global Positioning System. " },
      { text: "Living Reviews in Relativity, 6", em: true },
      { text: ", Article 1. https://doi.org/10.12942/lrr-2003-1" },
    ],
  },
  {
    id: "baier-2007",
    parts: [
      {
        text: "Baier, S. L., & Bergstrand, J. H. (2007). Do free trade agreements actually increase members’ international trade? ",
      },
      { text: "Journal of International Economics, 71", em: true },
      { text: "(1), 72–95. https://doi.org/10.1016/j.jinteco.2006.02.005" },
    ],
  },
  {
    id: "bacchetta-2012",
    parts: [
      {
        text: "Bacchetta, M., Beverelli, C., Cadot, O., Fugazza, M., Grether, J.-M., Helble, M., Nicita, A., & Piermartini, R. (2012). ",
      },
      { text: "A practical guide to trade policy analysis", em: true },
      {
        text: ". World Trade Organization; United Nations Conference on Trade and Development. https://www.wto.org/english/res_e/publications_e/wto_unctad12_e.htm",
      },
    ],
  },
  {
    id: "beugelsdijk-2018",
    parts: [
      {
        text: "Beugelsdijk, S., Kostova, T., Kunst, V. E., Spadafora, E., & van Essen, M. (2018). Cultural distance and firm internationalization: A meta-analytical review and theoretical implications. ",
      },
      { text: "Journal of Management, 44", em: true },
      { text: "(1), 89–130. https://doi.org/10.1177/0149206317729027" },
    ],
  },
  {
    id: "boardman-2018",
    parts: [
      { text: "Boardman, A. E., Greenberg, D. H., Vining, A. R., & Weimer, D. L. (2018). " },
      { text: "Cost-benefit analysis: Concepts and practice", em: true },
      { text: " (5th ed.). Cambridge University Press. https://doi.org/10.1017/9781108235594" },
    ],
  },
  {
    id: "cavendish-1798",
    parts: [
      { text: "Cavendish, H. (1798). Experiments to determine the density of the earth. " },
      { text: "Philosophical Transactions of the Royal Society of London, 88", em: true },
      { text: ", 469–526. https://doi.org/10.1098/rstl.1798.0022" },
    ],
  },
  {
    id: "correia-2020",
    parts: [
      {
        text: "Correia, S., Guimarães, P., & Zylkin, T. (2020). Fast Poisson estimation with high-dimensional fixed effects. ",
      },
      { text: "The Stata Journal, 20", em: true },
      { text: "(1), 95–115. https://doi.org/10.1177/1536867X20909691" },
    ],
  },
  {
    id: "gso-2026",
    parts: [
      {
        text: "Cục Thống kê. (2026). Báo cáo tình hình kinh tế – xã hội quý IV và năm 2025 [Socio-economic situation report, Q4 and 2025]. Bộ Tài chính. https://www.nso.gov.vn",
      },
    ],
  },
  {
    id: "dekle-2007",
    parts: [
      { text: "Dekle, R., Eaton, J., & Kortum, S. (2007). Unbalanced trade. " },
      { text: "American Economic Review, 97", em: true },
      { text: "(2), 351–355. https://doi.org/10.1257/aer.97.2.351" },
    ],
  },
  {
    id: "disdier-2008",
    parts: [
      {
        text: "Disdier, A.-C., & Head, K. (2008). The puzzling persistence of the distance effect on bilateral trade. ",
      },
      { text: "The Review of Economics and Statistics, 90", em: true },
      { text: "(1), 37–48. https://doi.org/10.1162/rest.90.1.37" },
    ],
  },
  {
    id: "donaldson-2016",
    parts: [
      {
        text: "Donaldson, D., & Hornbeck, R. (2016). Railroads and American economic growth: A “market access” approach. ",
      },
      { text: "The Quarterly Journal of Economics, 131", em: true },
      { text: "(2), 799–858. https://doi.org/10.1093/qje/qjw002" },
    ],
  },
  {
    id: "donaldson-2018",
    parts: [
      {
        text: "Donaldson, D. (2018). Railroads of the Raj: Estimating the impact of transportation infrastructure. ",
      },
      { text: "American Economic Review, 108", em: true },
      { text: "(4–5), 899–934. https://doi.org/10.1257/aer.20101199" },
    ],
  },
  {
    id: "dyson-1920",
    parts: [
      {
        text: "Dyson, F. W., Eddington, A. S., & Davidson, C. (1920). A determination of the deflection of light by the Sun's gravitational field, from observations made at the total eclipse of May 29, 1919. ",
      },
      {
        text: "Philosophical Transactions of the Royal Society of London. Series A, 220",
        em: true,
      },
      { text: ", 291–333. https://doi.org/10.1098/rsta.1920.0009" },
    ],
  },
  {
    id: "einstein-1916",
    parts: [
      {
        text: "Einstein, A. (1916). Die Grundlage der allgemeinen Relativitätstheorie [The foundation of the general theory of relativity]. ",
      },
      { text: "Annalen der Physik, 354", em: true },
      { text: "(7), 769–822. https://doi.org/10.1002/andp.19163540702" },
    ],
  },
  {
    id: "flyvbjerg-2002",
    parts: [
      {
        text: "Flyvbjerg, B., Holm, M. S., & Buhl, S. (2002). Underestimating costs in public works projects: Error or lie? ",
      },
      { text: "Journal of the American Planning Association, 68", em: true },
      { text: "(3), 279–295. https://doi.org/10.1080/01944360208976273" },
    ],
  },
  {
    id: "flyvbjerg-2005",
    parts: [
      {
        text: "Flyvbjerg, B., Skamris Holm, M. K., & Buhl, S. L. (2005). How (in)accurate are demand forecasts in public works projects? The case of transportation. ",
      },
      { text: "Journal of the American Planning Association, 71", em: true },
      { text: "(2), 131–146. https://doi.org/10.1080/01944360508976688" },
    ],
  },
  {
    id: "galilei-1914",
    parts: [
      { text: "Galilei, G. (1914). " },
      { text: "Dialogues concerning two new sciences", em: true },
      { text: " (H. Crew & A. de Salvio, Trans.). Macmillan. (Original work published 1638)" },
    ],
  },
  {
    id: "guiso-2009",
    parts: [
      {
        text: "Guiso, L., Sapienza, P., & Zingales, L. (2009). Cultural biases in economic exchange? ",
      },
      { text: "The Quarterly Journal of Economics, 124", em: true },
      { text: "(3), 1095–1131. https://doi.org/10.1162/qjec.2009.124.3.1095" },
    ],
  },
  {
    id: "harris-1954",
    parts: [
      {
        text: "Harris, C. D. (1954). The market as a factor in the localization of industry in the United States. ",
      },
      { text: "Annals of the Association of American Geographers, 44", em: true },
      { text: "(4), 315–348. https://doi.org/10.1080/00045605409352140" },
    ],
  },
  {
    id: "head-2014",
    parts: [
      {
        text: "Head, K., & Mayer, T. (2014). Gravity equations: Workhorse, toolkit, and cookbook. In G. Gopinath, E. Helpman, & K. Rogoff (Eds.), ",
      },
      { text: "Handbook of international economics", em: true },
      {
        text: " (Vol. 4, pp. 131–195). Elsevier. https://doi.org/10.1016/B978-0-444-54314-1.00003-3",
      },
    ],
  },
  {
    id: "hofstede-2010",
    parts: [
      { text: "Hofstede, G., Hofstede, G. J., & Minkov, M. (2010). " },
      { text: "Cultures and organizations: Software of the mind", em: true },
      { text: " (3rd ed.). McGraw-Hill." },
    ],
  },
  {
    id: "kaufmann-2011",
    parts: [
      {
        text: "Kaufmann, D., Kraay, A., & Mastruzzi, M. (2011). The Worldwide Governance Indicators: Methodology and analytical issues. ",
      },
      { text: "Hague Journal on the Rule of Law, 3", em: true },
      { text: "(2), 220–246. https://doi.org/10.1017/S1876404511200046" },
    ],
  },
  {
    id: "kepler-1997",
    parts: [
      { text: "Kepler, J. (1997). " },
      { text: "The harmony of the world", em: true },
      {
        text: " (E. J. Aiton, A. M. Duncan, & J. V. Field, Trans.). American Philosophical Society. (Original work published 1619)",
      },
    ],
  },
  {
    id: "kogut-1988",
    parts: [
      {
        text: "Kogut, B., & Singh, H. (1988). The effect of national culture on the choice of entry mode. ",
      },
      { text: "Journal of International Business Studies, 19", em: true },
      { text: "(3), 411–432. https://doi.org/10.1057/palgrave.jibs.8490394" },
    ],
  },
  {
    id: "linder-1961",
    parts: [
      { text: "Linder, S. B. (1961). " },
      { text: "An essay on trade and transformation", em: true },
      { text: ". Almqvist & Wiksell." },
    ],
  },
  {
    id: "majumdar-2023",
    parts: [
      {
        text: "Majumdar, D., & Basu, S. (2023). Exchange rate uncertainty and India's bilateral trade: A gravity model approach. ",
      },
      { text: "Arthaniti: Journal of Economic Theory and Practice", em: true },
      { text: ". Advance online publication. https://doi.org/10.1177/09767479231178953" },
    ],
  },
  {
    id: "melitz-2008",
    parts: [
      { text: "Melitz, J. (2008). Language and foreign trade. " },
      { text: "European Economic Review, 52", em: true },
      { text: "(4), 667–699. https://doi.org/10.1016/j.euroecorev.2007.05.002" },
    ],
  },
  {
    id: "melitz-2014",
    parts: [
      {
        text: "Melitz, J., & Toubal, F. (2014). Native language, spoken language, translation and trade. ",
      },
      { text: "Journal of International Economics, 93", em: true },
      { text: "(2), 351–363. https://doi.org/10.1016/j.jinteco.2014.04.004" },
    ],
  },
  {
    id: "mohr-2025",
    parts: [
      {
        text: "Mohr, P. J., Newell, D. B., Taylor, B. N., & Tiesinga, E. (2025). CODATA recommended values of the fundamental physical constants: 2022. ",
      },
      { text: "Reviews of Modern Physics, 97", em: true },
      { text: ", Article 025002. https://doi.org/10.1103/RevModPhys.97.025002" },
    ],
  },
  {
    id: "newton-1999",
    parts: [
      { text: "Newton, I. (1999). " },
      { text: "The Principia: Mathematical principles of natural philosophy", em: true },
      {
        text: " (I. B. Cohen & A. Whitman, Trans.). University of California Press. (Original work published 1687)",
      },
    ],
  },
  {
    id: "pathak-2026",
    parts: [
      { text: "Pathak, A. (2026, June 30). " },
      { text: "Is FDI enough? The quality versus quantity debate", em: true },
      { text: ". Hinrich Foundation. https://www.hinrichfoundation.com/research/fdi" },
    ],
  },
  {
    id: "phan-2019",
    parts: [
      {
        text: "Phan, A. T., & Do, T. H. (2019). Tác động của khoảng cách, quy mô thị trường và dòng vốn FDI vào Việt Nam giai đoạn 2006–2015: Ứng dụng mô hình lực hấp dẫn [The impact of distance and market size on FDI into Vietnam, 2006–2015: Applying the gravity model]. ",
      },
      { text: "Tạp chí Kinh tế Đối ngoại", em: true },
      { text: ", (114), 14–26." },
    ],
  },
  {
    id: "pwc-2025",
    parts: [
      { text: "PwC Vietnam. (2025). " },
      { text: "Vietnam economic update 9M 2025", em: true },
      { text: ". PwC (Vietnam) Company Limited. https://www.pwc.com/vn" },
    ],
  },
  {
    id: "rubin-1970",
    parts: [
      {
        text: "Rubin, V. C., & Ford, W. K., Jr. (1970). Rotation of the Andromeda Nebula from a spectroscopic survey of emission regions. ",
      },
      { text: "The Astrophysical Journal, 159", em: true },
      { text: ", 379–403. https://doi.org/10.1086/150317" },
    ],
  },
  {
    id: "shenkar-2001",
    parts: [
      {
        text: "Shenkar, O. (2001). Cultural distance revisited: Towards a more rigorous conceptualization and measurement of cultural differences. ",
      },
      { text: "Journal of International Business Studies, 32", em: true },
      { text: "(3), 519–535. https://doi.org/10.1057/palgrave.jibs.8490982" },
    ],
  },
  {
    id: "silva-2006",
    parts: [
      { text: "Santos Silva, J. M. C., & Tenreyro, S. (2006). The log of gravity. " },
      { text: "The Review of Economics and Statistics, 88", em: true },
      { text: "(4), 641–658. https://doi.org/10.1162/rest.88.4.641" },
    ],
  },
  {
    id: "stukeley-1936",
    parts: [
      { text: "Stukeley, W. (1936). " },
      { text: "Memoirs of Sir Isaac Newton's life", em: true },
      { text: " (A. H. White, Ed.). Taylor & Francis. (Original work written 1752)" },
    ],
  },
  {
    id: "tinbergen-1962",
    parts: [
      { text: "Tinbergen, J. (1962). " },
      {
        text: "Shaping the world economy: Suggestions for an international economic policy",
        em: true,
      },
      { text: ". Twentieth Century Fund." },
    ],
  },
  {
    id: "westfall-1980",
    parts: [
      { text: "Westfall, R. S. (1980). " },
      { text: "Never at rest: A biography of Isaac Newton", em: true },
      { text: ". Cambridge University Press." },
    ],
  },
  {
    id: "williams-nd",
    parts: [
      { text: "Williams, D. R. (n.d.). " },
      { text: "Planetary fact sheet – Metric", em: true },
      {
        text: ". NASA Goddard Space Flight Center. Retrieved October 12, 2026, from https://nssdc.gsfc.nasa.gov/planetary/factsheet/",
      },
    ],
  },
  {
    id: "xuan-2008",
    parts: [
      {
        text: "Xuan, N. T., & Xing, Y. (2008). Foreign direct investment and exports: The experiences of Vietnam. ",
      },
      { text: "Economics of Transition, 16", em: true },
      { text: "(2), 183–197. https://doi.org/10.1111/j.1468-0351.2008.00321.x" },
    ],
  },
  {
    id: "yotov-2016",
    parts: [
      { text: "Yotov, Y. V., Piermartini, R., Monteiro, J.-A., & Larch, M. (2016). " },
      {
        text: "An advanced guide to trade policy analysis: The structural gravity model",
        em: true,
      },
      {
        text: ". World Trade Organization; United Nations Conference on Trade and Development. https://www.wto.org/english/res_e/booksp_e/advancedwtounctad2016_e.pdf",
      },
    ],
  },
];

/** One reference as plain text, for exports that cannot carry italics. */
export function refText(id: string): string {
  const r = REFS.find((x) => x.id === id);
  return r ? r.parts.map((p) => p.text).join("") : "";
}
