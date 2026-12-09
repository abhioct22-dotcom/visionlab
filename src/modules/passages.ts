export interface Passage {
  subject: 'Chemistry' | 'Law' | 'Psychology' | 'History';
  title: string;
  text: string;
  question: string;
  /** First option is the correct answer; options are shuffled on screen. */
  options: [string, string, string];
}

/** Short original passages written for VisionLab. General-interest summaries, not legal or medical advice. */
export const PASSAGES: Passage[] = [
  {
    subject: 'Chemistry',
    title: 'How catalysts work',
    text: 'A catalyst speeds up a chemical reaction without being used up by it. It works by offering an alternative pathway with a lower activation energy, the minimum energy colliding particles need in order to react. Because more collisions now have enough energy, the reaction reaches equilibrium faster. A catalyst does not, however, change the position of equilibrium: it speeds up the forward and reverse reactions equally. Enzymes are biological catalysts. Each has an active site whose shape fits particular substrate molecules, which is why most enzymes act on only one reaction or a small group of related reactions.',
    question: 'What does a catalyst lower?',
    options: ['The activation energy', 'The position of equilibrium', 'The temperature of the mixture'],
  },
  {
    subject: 'Chemistry',
    title: 'The pH scale',
    text: 'The pH scale describes how acidic or basic a water solution is. It is based on the concentration of hydrogen ions and is logarithmic, so each step of one unit represents a tenfold change. A solution of pH 3 therefore has ten times the hydrogen ion concentration of a solution of pH 4. Pure water at 25 °C has a pH of 7, which is called neutral. Values below 7 are acidic and values above 7 are basic. Buffers, mixtures of a weak acid and its conjugate base, resist changes in pH when small amounts of acid or base are added, which helps keep blood close to pH 7.4.',
    question: 'Compared with a pH 4 solution, a pH 3 solution has…',
    options: ['Ten times more hydrogen ions', 'One more hydrogen ion', 'Half as many hydrogen ions'],
  },
  {
    subject: 'Chemistry',
    title: 'Groups of the periodic table',
    text: 'Elements in the same group of the periodic table tend to behave alike because they have the same number of electrons in their outer shell. The noble gases, such as helium, neon and argon, have full outer shells and rarely react. The alkali metals in group 1 have a single outer electron that they lose easily, so they react vigorously with water, producing hydrogen gas and a metal hydroxide. Reactivity increases down the group: lithium fizzes steadily, sodium darts across the surface, and potassium reacts so strongly that the hydrogen it releases catches fire.',
    question: 'Why do noble gases rarely react?',
    options: ['Their outer electron shells are full', 'They are alkali metals', 'They have a single outer electron'],
  },
  {
    subject: 'Law',
    title: 'Precedent',
    text: 'In common law systems, courts follow the principle of precedent, known in Latin as stare decisis, meaning "to stand by things decided". When a higher court decides a point of law, lower courts in the same hierarchy are generally bound to follow that decision in later cases with similar facts. The binding part of a judgment is the ratio decidendi, the legal reasoning necessary for the decision. Other remarks, called obiter dicta, may be persuasive but are not binding. Precedent promotes consistency and predictability, while still allowing courts to distinguish cases whose material facts differ.',
    question: 'Which part of a judgment is binding on lower courts?',
    options: ['The ratio decidendi', 'The obiter dicta', 'The summary of the facts'],
  },
  {
    subject: 'Law',
    title: 'Forming a contract',
    text: 'A legally binding contract usually requires several elements. There must be an offer, and an acceptance that matches its terms; a reply that changes the terms is treated as a counter-offer rather than an acceptance. In common law systems each party must also provide consideration, something of value given in exchange, such as money, goods or a promise. The parties must intend to create legal relations and must have the capacity to contract. Agreements between family members are often presumed not to be intended as legally binding, whereas commercial agreements are presumed to be.',
    question: 'A reply that changes the terms of an offer is treated as…',
    options: ['A counter-offer', 'An acceptance', 'Consideration'],
  },
  {
    subject: 'Law',
    title: 'The burden of proof',
    text: "In criminal trials in many countries, the prosecution carries the burden of proving the defendant's guilt. The standard is high: guilt must be proved beyond reasonable doubt. This reflects the presumption of innocence, the principle that a person is treated as innocent until proven guilty. Civil cases, such as disputes over contracts or negligence, use a lower standard called the balance of probabilities, under which a claim succeeds if it is more likely than not to be true. The different standards reflect the more serious consequences of a criminal conviction.",
    question: 'Which standard of proof is used in civil cases?',
    options: ['The balance of probabilities', 'Beyond reasonable doubt', 'The presumption of innocence'],
  },
  {
    subject: 'Psychology',
    title: 'Working memory',
    text: 'Working memory is the system that holds and manipulates information over short periods, such as remembering a phone number while dialling it. In the model proposed by Baddeley and Hitch in 1974, it has several parts: a phonological loop for sounds and words, a visuospatial sketchpad for images and locations, and a central executive that directs attention between them. An episodic buffer was added to the model in 2000. Working memory capacity is limited, which is why grouping items into meaningful chunks, such as splitting a long number into sets of three or four digits, makes them easier to hold.',
    question: 'Which component handles images and locations?',
    options: ['The visuospatial sketchpad', 'The phonological loop', 'The episodic buffer'],
  },
  {
    subject: 'Psychology',
    title: 'Classical conditioning',
    text: 'Classical conditioning was described by the physiologist Ivan Pavlov, who studied digestion in dogs. He noticed that the dogs began to salivate not only when food arrived but also at signals that usually came before it. In his experiments, a neutral stimulus, such as a sound, was repeatedly presented just before food. Eventually the sound alone produced salivation. The food is called the unconditioned stimulus, and the sound becomes the conditioned stimulus. If the sound is then presented many times without food, the learned response gradually weakens, a process called extinction.',
    question: 'What is the weakening of the learned response called?',
    options: ['Extinction', 'Generalisation', 'Reinforcement'],
  },
  {
    subject: 'Psychology',
    title: 'Confirmation bias',
    text: 'Confirmation bias is the tendency to search for, interpret and remember information in a way that supports what we already believe. A person convinced that a particular diet works may notice success stories and overlook failures. The bias affects experts as well as laypeople, which is why science relies on methods that guard against it, such as control groups, blinding and pre-registered hypotheses. One practical way to reduce its influence is to ask deliberately what evidence would show that your belief is wrong, and then to look for that evidence.',
    question: 'Which practice helps reduce confirmation bias?',
    options: ['Looking for evidence that could prove you wrong', 'Reading only sources you agree with', 'Relying on memorable success stories'],
  },
  {
    subject: 'History',
    title: 'The printing press',
    text: 'Around 1440, Johannes Gutenberg developed a printing press with movable metal type in Mainz, Germany. Individual letters cast in metal could be arranged into pages, inked and pressed onto paper, then reused. His best-known work, a Latin Bible, was completed around 1455. Printing made books far cheaper and faster to produce than copying by hand, and printing shops spread rapidly across Europe in the following decades. The wider availability of texts helped spread new ideas during the Renaissance and the Reformation, and encouraged rising literacy.',
    question: 'In which city did Gutenberg develop his press?',
    options: ['Mainz', 'Venice', 'Paris'],
  },
  {
    subject: 'History',
    title: 'The Indus Valley Civilisation',
    text: "The Indus Valley Civilisation flourished in what are now Pakistan and north-west India, reaching its mature phase between roughly 2600 and 1900 BCE. Its cities, including Harappa and Mohenjo-daro, were laid out with remarkable planning: streets on a grid, standardised baked bricks and covered drains. Archaeologists have also found uniform weights and carved seals, which suggest organised trade, including with Mesopotamia. The Indus script, found on many seals, has still not been deciphered, so much about the civilisation's language and government remains unknown.",
    question: 'What is true of the Indus script?',
    options: ['It has not been deciphered', 'It was an early form of Latin', 'It was used only in Mesopotamia'],
  },
  {
    subject: 'History',
    title: 'Magna Carta',
    text: 'Magna Carta was agreed by King John of England in 1215 at Runnymede, after a rebellion by powerful barons. It set limits on royal power, including the principle that free men could not be imprisoned or deprived of their property except by the lawful judgment of their peers or by the law of the land. The Pope annulled the original charter within months, but revised versions were reissued in later years. Although most of its clauses dealt with medieval concerns, it later became a symbol of the idea that rulers are subject to the law.',
    question: 'In which year was Magna Carta agreed?',
    options: ['1215', '1066', '1415'],
  },
];
