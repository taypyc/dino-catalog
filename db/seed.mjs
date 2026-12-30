import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DATABASE_URL =
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.DATABASE_URL ||
  "postgresql://dino_user:dino_pass@127.0.0.1:5432/dinocatalog";

const isLocalHost =
  DATABASE_URL.includes("127.0.0.1") || DATABASE_URL.includes("localhost");
const useSsl =
  process.env.PGSSLMODE !== "disable" &&
  !DATABASE_URL.includes("sslmode=disable") &&
  (!isLocalHost || DATABASE_URL.includes("sslmode=require"));

const CLADES = [
  {
    slug: "tyrannosauroidea",
    name_en: "Tyrannosauroids",
    name_uk: "Тиранозавроїди",
    dino_order: "Saurischia",
    parent_group_en: "Theropoda",
    parent_group_uk: "Тероподи",
    description_en:
      "Apex bipedal predators with bone-crushing jaws, binocular vision, and reduced two-fingered forelimbs.",
    description_uk:
      "Вершинні двоногі хижаки з найпотужнішим укусом серед наземних тварин, бінокулярним зором і двопалими передніми лапами.",
    era_span: "165–66 MYA",
    sort_order: 1,
  },
  {
    slug: "spinosauridae",
    name_en: "Spinosaurids",
    name_uk: "Спінозавриди",
    dino_order: "Saurischia",
    parent_group_en: "Theropoda",
    parent_group_uk: "Тероподи",
    description_en:
      "Semi-aquatic fish-eating theropods with elongated crocodile-like snouts, conical teeth, and tall neural spines.",
    description_uk:
      "Напівводні рибоїдні тероподи з витягнутими крокодилячими щелепами, конічними зубами та високим спинним вітрилом.",
    era_span: "130–93 MYA",
    sort_order: 2,
  },
  {
    slug: "allosauroidea",
    name_en: "Allosauroids (Carnosaurs)",
    name_uk: "Аллозавроїди (Карнозаври)",
    dino_order: "Saurischia",
    parent_group_en: "Theropoda",
    parent_group_uk: "Тероподи",
    description_en:
      "Large Jurassic and Cretaceous predators built for slicing flesh with blade-like serrated teeth.",
    description_uk:
      "Великі хижаки юри й крейди з легшим черепом і гострими зубами-лезами, пристосованими для полювання на завроподів.",
    era_span: "170–90 MYA",
    sort_order: 3,
  },
  {
    slug: "ceratosauria",
    name_en: "Ceratosaurs & Abelisaurs",
    name_uk: "Цератозаври та Абелізаври",
    dino_order: "Saurischia",
    parent_group_en: "Theropoda",
    parent_group_uk: "Тероподи",
    description_en:
      "Horned and crested predators dominant in Gondwana, characterized by stubby arms and deep skulls.",
    description_uk:
      "Рогаті й гребенясті хижаки Південної півкулі з коротким високим черепом та надзвичайно редукованими передніми лапами.",
    era_span: "195–66 MYA",
    sort_order: 4,
  },
  {
    slug: "dromaeosauridae",
    name_en: "Dromaeosaurids (Raptors)",
    name_uk: "Дромеозавриди («Раптори»)",
    dino_order: "Saurischia",
    parent_group_en: "Theropoda",
    parent_group_uk: "Тероподи",
    description_en:
      "Agile feathered predators with stiff balancing tails and enlarged sickle-shaped killing claws on each foot.",
    description_uk:
      "Спритні пернаті хижаки з жорстким хвостом-балансиром і великим серпоподібним кігтем на другому пальці задньої лапи.",
    era_span: "140–66 MYA",
    sort_order: 5,
  },
  {
    slug: "therizinosauria",
    name_en: "Therizinosaurs & Oviraptorosaurs",
    name_uk: "Теризинозаври й Овірапторозаври",
    dino_order: "Saurischia",
    parent_group_en: "Theropoda",
    parent_group_uk: "Тероподи",
    description_en:
      "Bizarre feathered theropods that shifted to herbivory or omnivory, sporting metre-long scythe claws or toothless beaks.",
    description_uk:
      "Незвичні пернаті тероподи, які перейшли на рослинну або змішану дієту, вирізняючись метровими кігтями або беззубими дзьобами.",
    era_span: "130–66 MYA",
    sort_order: 6,
  },
  {
    slug: "ornithomimosauria",
    name_en: "Ornithomimosaurs",
    name_uk: "Орнітомімозаври",
    dino_order: "Saurischia",
    parent_group_en: "Theropoda",
    parent_group_uk: "Тероподи",
    description_en:
      "Fast-running, ostrich-like feathered dinosaurs with long legs, toothless beaks, and large eyes.",
    description_uk:
      "Швидкісні страусоподібні пернаті динозаври з довгими ногами, беззубим дзьобом і великими очима.",
    era_span: "130–66 MYA",
    sort_order: 7,
  },
  {
    slug: "avialae",
    name_en: "Avialae (Bird-line Dinosaurs)",
    name_uk: "Авіали (Птахоподібні динозаври)",
    dino_order: "Saurischia",
    parent_group_en: "Theropoda",
    parent_group_uk: "Тероподи",
    description_en:
      "Winged feathered dinosaurs that gave rise to all ~11,000 living species of modern birds (Aves).",
    description_uk:
      "Крилаті пернаті динозаври, від яких походять усі ~11 000 видів сучасних птахів (Aves).",
    era_span: "150 MYA–Present",
    sort_order: 8,
  },
  {
    slug: "prosauropods",
    name_en: "Basal Sauropodomorphs",
    name_uk: "Базальні завроподоморфи («Прозавроподи»)",
    dino_order: "Saurischia",
    parent_group_en: "Sauropodomorpha",
    parent_group_uk: "Завроподоморфи",
    description_en:
      "Early Triassic and Jurassic long-necked herbivores capable of bipedal locomotion and grasping branches.",
    description_uk:
      "Ранні тріасові й юрські довгошиї травоїдні, що пересувалися на двох або чотирьох ногах і стали предками завроподів.",
    era_span: "230–180 MYA",
    sort_order: 9,
  },
  {
    slug: "diplodocoidea",
    name_en: "Diplodocoids",
    name_uk: "Диплодокоїди",
    dino_order: "Saurischia",
    parent_group_en: "Sauropodomorpha",
    parent_group_uk: "Завроподоморфи",
    description_en:
      "Immense whip-tailed sauropods with horizontal sweeping necks and peg-like teeth for stripping ferns.",
    description_uk:
      "Надзвичайно довгі завроподи з горизонтальною шиєю, кілкоподібними зубами та довгим хвостом-батогом.",
    era_span: "165–95 MYA",
    sort_order: 10,
  },
  {
    slug: "brachiosauridae",
    name_en: "Brachiosaurids (Macronaria)",
    name_uk: "Брахіозавриди (Макронарії)",
    dino_order: "Saurischia",
    parent_group_en: "Sauropodomorpha",
    parent_group_uk: "Завроподоморфи",
    description_en:
      "High-browsing sauropods whose front legs exceeded their hind legs, elevating their heads into the treetops.",
    description_uk:
      "«Жирафи мезозою» з передніми ногами довшими за задні, що дозволяло об'їдати крони дерев на висоті понад 12 м.",
    era_span: "155–110 MYA",
    sort_order: 11,
  },
  {
    slug: "titanosauria",
    name_en: "Titanosaurs",
    name_uk: "Титанозаври",
    dino_order: "Saurischia",
    parent_group_en: "Sauropodomorpha",
    parent_group_uk: "Завроподоморфи",
    description_en:
      "The heaviest land animals in Earth history, thriving globally until the end of the Cretaceous.",
    description_uk:
      "Найбільші й найважчі наземні тварини за всю історію Землі, що процвітали аж до кінця крейдового періоду.",
    era_span: "140–66 MYA",
    sort_order: 12,
  },
  {
    slug: "stegosauria",
    name_en: "Stegosaurs",
    name_uk: "Стегозаври",
    dino_order: "Ornithischia",
    parent_group_en: "Thyreophora",
    parent_group_uk: "Тиреофори",
    description_en:
      "Plated herbivores with twin rows of dorsal osteoderms and a four-spiked tail weapon (thagomizer).",
    description_uk:
      "Травоїдні з подвійним рядом вертикальних спинних пластин і грізними шипами на кінці хвоста (тагомайзером).",
    era_span: "168–125 MYA",
    sort_order: 13,
  },
  {
    slug: "ankylosauria",
    name_en: "Ankylosaurs & Nodosaurs",
    name_uk: "Анкілозаври та Нодозаври",
    dino_order: "Ornithischia",
    parent_group_en: "Thyreophora",
    parent_group_uk: "Тиреофори",
    description_en:
      "Heavily armored living tanks clad in bony plates, shoulder spikes, and often a massive bone tail club.",
    description_uk:
      "«Живі танки» крейди, повністю вкриті суцільною кістяною бронею, шипами й часто оснащені важкою хвостовою булавою.",
    era_span: "165–66 MYA",
    sort_order: 14,
  },
  {
    slug: "iguanodontia",
    name_en: "Iguanodontians",
    name_uk: "Ігуанодонти",
    dino_order: "Ornithischia",
    parent_group_en: "Ornithopoda",
    parent_group_uk: "Орнітоподи",
    description_en:
      "Versatile bipedal/quadrupedal plant-eaters armed with conical thumb spikes and efficient chewing jaws.",
    description_uk:
      "Універсальні травоїдні, здатні ходити на двох і чотирьох ногах, із гострим захисним шипом на великому пальці.",
    era_span: "165–66 MYA",
    sort_order: 15,
  },
  {
    slug: "hadrosauridae",
    name_en: "Hadrosaurs (Duck-bills)",
    name_uk: "Гадрозаври («Качкодзьобі»)",
    dino_order: "Ornithischia",
    parent_group_en: "Ornithopoda",
    parent_group_uk: "Орнітоподи",
    description_en:
      "Herding duck-billed herbivores with dental batteries of hundreds of teeth and hollow acoustic head crests.",
    description_uk:
      "Стадні качкодзьобі травоїдні із сотнями змінних зубів та порожнистими кістяними гребенями-резонаторами.",
    era_span: "85–66 MYA",
    sort_order: 16,
  },
  {
    slug: "ceratopsia",
    name_en: "Ceratopsians (Horned)",
    name_uk: "Цератопси (Рогаті)",
    dino_order: "Ornithischia",
    parent_group_en: "Marginocephalia",
    parent_group_uk: "Маргіноцефали",
    description_en:
      "Beaked herbivores sporting ornate bony neck frills and dramatic facial horns for defense and display.",
    description_uk:
      "Рослиноїдні з папугоподібним дзьобом, широким кістяним коміром і різноманітними рогами для захисту й демонстрації.",
    era_span: "160–66 MYA",
    sort_order: 17,
  },
  {
    slug: "pachycephalosauria",
    name_en: "Pachycephalosaurs (Dome-heads)",
    name_uk: "Пахіцефалозаври (Товстоголові)",
    dino_order: "Ornithischia",
    parent_group_en: "Marginocephalia",
    parent_group_uk: "Маргіноцефали",
    description_en:
      "Bipedal ornithischians with extraordinarily thick solid-bone skull domes ringed by ornamental spikes.",
    description_uk:
      "Двоногі динозаври з надміцним суцільнокістяним куполом на черепі завтовшки до 25 см, оточеним шипами.",
    era_span: "85–66 MYA",
    sort_order: 18,
  },
  {
    slug: "non-dinosaurs",
    name_en: "Non-Dinosaur Contemporaries",
    name_uk: "Не динозаври (поширені помилки)",
    dino_order: "Non-Dinosaur",
    parent_group_en: "Other Prehistoric Reptiles & Synapsids",
    parent_group_uk: "Інші доісторичні рептилії та синапсиди",
    description_en:
      "Famous flying pterosaurs, marine reptiles, and Permian synapsids frequently mistaken for dinosaurs.",
    description_uk:
      "Відомі літаючі птерозаври, морські рептилії та пермські синапсиди, яких часто помилково відносять до динозаврів.",
    era_span: "295–66 MYA",
    sort_order: 19,
  },
];

const DINOSAURS = [
  {
    slug: "tyrannosaurus-rex",
    name_en: "Tyrannosaurus rex",
    name_uk: "Тиранозавр рекс",
    scientific_name: "Tyrannosaurus rex",
    clade_slug: "tyrannosauroidea",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "68–66 MYA",
    diet: "Carnivore",
    length_m: 12.3,
    height_m: 3.9,
    weight_kg: 8800,
    region_en: "Western North America (Laramidia)",
    region_uk: "Захід Північної Америки (Ларамідія)",
    summary_en:
      "One of the largest terrestrial carnivores ever known, equipped with a 1.5-metre skull, keen stereo vision, and bite forces exceeding 35,000 newtons capable of pulverizing bone.",
    summary_uk:
      "Один із найбільших наземних хижаків в історії Землі з півтораметровим черепом, гострим бінокулярним зором і силою укусу понад 35 000 ньютонів, здатною трощити кістки.",
    key_feature_en: "Bone-crushing jaws & binocular vision",
    key_feature_uk: "Щелепи, що трощать кістки, та бінокулярний зір",
    notable_genera: ["Tyrannosaurus", "Tarbosaurus", "Albertosaurus", "Gorgosaurus", "Daspletosaurus", "Yutyrannus"],
    image_url: "/images/tyrannosaurus.jpg",
    skeleton_image_url: "/images/tyrannosaurus_skeleton.jpg",
    featured: true,
    likes_count: 142,
  },
  {
    slug: "spinosaurus-aegyptiacus",
    name_en: "Spinosaurus",
    name_uk: "Спінозавр",
    scientific_name: "Spinosaurus aegyptiacus",
    clade_slug: "spinosauridae",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "99–93 MYA",
    diet: "Piscivore",
    length_m: 14.0,
    height_m: 4.3,
    weight_kg: 7400,
    region_en: "North Africa (Egypt, Morocco)",
    region_uk: "Північна Африка (Єгипет, Марокко)",
    summary_en:
      "The longest known predatory dinosaur, adapted for riverine life with a dense skeleton, paddle-like tail, elongated crocodilian snout, and a dramatic 1.6-metre dorsal sail.",
    summary_uk:
      "Найдовший відомий хижий динозавр, пристосований до напівводного життя: мав щільні кістки, веслоподібний хвіст, крокодилячу морду й 1,6-метрове «вітрило» на спині.",
    key_feature_en: "Semi-aquatic paddle tail & dorsal sail",
    key_feature_uk: "Веслоподібний хвіст і спинне «вітрило»",
    notable_genera: ["Spinosaurus", "Baryonyx", "Suchomimus", "Irritator", "Ichthyovenator"],
    image_url: "/images/spinosaurus.png",
    skeleton_image_url: null,
    featured: true,
    likes_count: 118,
  },
  {
    slug: "allosaurus-fragilis",
    name_en: "Allosaurus",
    name_uk: "Аллозавр",
    scientific_name: "Allosaurus fragilis",
    clade_slug: "allosauroidea",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Jurassic",
    era_mya: "155–145 MYA",
    diet: "Carnivore",
    length_m: 9.7,
    height_m: 3.1,
    weight_kg: 2300,
    region_en: "North America & Portugal",
    region_uk: "Північна Америка та Португалія",
    summary_en:
      "The dominant apex predator of the Late Jurassic Morrison Formation, hunting stegosaurs and young sauropods using sharp blade-like teeth and three-clawed grasping hands.",
    summary_uk:
      "Головний хижак пізньої юри, що полював на стегозаврів і молодих завроподів за допомогою гострих зубів-лез і сильних трипалих лап із кігтями.",
    key_feature_en: "Serrated slicing teeth & brow crests",
    key_feature_uk: "Зуби-леза та гребені над очима",
    notable_genera: ["Allosaurus", "Giganotosaurus", "Carcharodontosaurus", "Mapusaurus", "Acrocanthosaurus"],
    image_url: "/images/allosaurus.png",
    skeleton_image_url: null,
    featured: false,
    likes_count: 74,
  },
  {
    slug: "carnotaurus-sastrei",
    name_en: "Carnotaurus",
    name_uk: "Карнотавр",
    scientific_name: "Carnotaurus sastrei",
    clade_slug: "ceratosauria",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "71–69 MYA",
    diet: "Carnivore",
    length_m: 7.8,
    height_m: 2.9,
    weight_kg: 1500,
    region_en: "Patagonia, Argentina",
    region_uk: "Патагонія, Аргентина",
    summary_en:
      "Known as the 'meat-eating bull', this speedy South American abelisaur had thick bull-like horns above its eyes, vestigial immobile arms, and powerful tail muscles for sprinting.",
    summary_uk:
      "«М'ясоїдний бик» із Патагонії — швидкісний південноамериканський абелізавр із характерними рогами над очима, крихітними лапками й потужним хвостом для спринту.",
    key_feature_en: "Bull-like brow horns & high-speed build",
    key_feature_uk: "Бичачі роги над очима й спринтерська статура",
    notable_genera: ["Carnotaurus", "Ceratosaurus", "Majungasaurus", "Abelisaurus", "Rajasaurus"],
    image_url: "/images/carnotaurus.png",
    skeleton_image_url: null,
    featured: false,
    likes_count: 86,
  },
  {
    slug: "velociraptor-mongoliensis",
    name_en: "Velociraptor",
    name_uk: "Велоцираптор",
    scientific_name: "Velociraptor mongoliensis",
    clade_slug: "dromaeosauridae",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "75–71 MYA",
    diet: "Carnivore",
    length_m: 2.0,
    height_m: 0.6,
    weight_kg: 18,
    region_en: "Mongolia & Northern China",
    region_uk: "Монголія та Північний Китай",
    summary_en:
      "Far smaller than in films—roughly turkey-sized—Velociraptor was fully feathered with wing-like forearms and used its 6.5 cm sickle toe claw to pin desert prey like Protoceratops.",
    summary_uk:
      "Насправді значно менший, ніж у кіно (завбільшки з індика), велоцираптор був укритий пір'ям, мав крилоподібні передні лапи й 6,5-сантиметровий серпоподібний кіготь для утримання здобичі.",
    key_feature_en: "Plumed wings & sickle killing claw",
    key_feature_uk: "Пір'яний покрив і серпоподібний кіготь",
    notable_genera: ["Velociraptor", "Deinonychus", "Utahraptor", "Microraptor", "Dakotaraptor"],
    image_url: "/images/velociraptor.png",
    skeleton_image_url: null,
    featured: true,
    likes_count: 129,
  },
  {
    slug: "therizinosaurus-cheloniformis",
    name_en: "Therizinosaurus",
    name_uk: "Теризинозавр",
    scientific_name: "Therizinosaurus cheloniformis",
    clade_slug: "therizinosauria",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "70–66 MYA",
    diet: "Herbivore",
    length_m: 10.0,
    height_m: 4.5,
    weight_kg: 5000,
    region_en: "Mongolia (Nemegt Formation)",
    region_uk: "Монголія (формація Немегт)",
    summary_en:
      "One of the strangest dinosaurs ever discovered: a pot-bellied, feathered herbivorous theropod carrying the longest claws of any land animal—curved scythes up to 1 metre long.",
    summary_uk:
      "Один із найдивніших динозаврів: пернатий рослиноїдний теропод із найдовшими кігтями серед усіх наземних тварин — вигнутими косами завдовжки до 1 метра.",
    key_feature_en: "1-metre scythe claws on feathered arms",
    key_feature_uk: "Метрові кігті-коси на передніх лапах",
    notable_genera: ["Therizinosaurus", "Nothronychus", "Beipiaosaurus", "Oviraptor", "Citipati", "Gigantoraptor"],
    image_url: "/images/therizinosaurus.png",
    skeleton_image_url: null,
    featured: false,
    likes_count: 91,
  },
  {
    slug: "gallimimus-bullatus",
    name_en: "Gallimimus",
    name_uk: "Галлімім",
    scientific_name: "Gallimimus bullatus",
    clade_slug: "ornithomimosauria",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "70 MYA",
    diet: "Omnivore",
    length_m: 6.0,
    height_m: 2.0,
    weight_kg: 440,
    region_en: "Mongolia (Gobi Desert)",
    region_uk: "Монголія (пустеля Гобі)",
    summary_en:
      "A sleek, long-legged ostrich-mimic dinosaur built for speeds up to 55 km/h. Its broad, toothless beak likely sifted small aquatic creatures and vegetation from shallow rivers.",
    summary_uk:
      "Стрімкий довгоногий «страусоподібний» динозавр, здатний бігати зі швидкістю до 55 км/год. Широким беззубим дзьобом проціджував дрібних істот і рослини з мілководдя.",
    key_feature_en: "Ostrich-like speed & filter-feeding beak",
    key_feature_uk: "Страусоподібна швидкість і беззубий дзьоб",
    notable_genera: ["Gallimimus", "Struthiomimus", "Ornithomimus", "Deinocheirus"],
    image_url: "/images/gallimimus.png",
    skeleton_image_url: null,
    featured: false,
    likes_count: 52,
  },
  {
    slug: "archaeopteryx-lithographica",
    name_en: "Archaeopteryx",
    name_uk: "Археоптерикс",
    scientific_name: "Archaeopteryx lithographica",
    clade_slug: "avialae",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Jurassic",
    era_mya: "150–148 MYA",
    diet: "Carnivore",
    length_m: 0.5,
    height_m: 0.25,
    weight_kg: 1,
    region_en: "Bavaria, Germany",
    region_uk: "Баварія, Німеччина",
    summary_en:
      "The iconic evolutionary bridge between non-avian dinosaurs and modern birds, preserving asymmetrical flight feathers alongside sharp teeth, clawed wings, and a long bony tail.",
    summary_uk:
      "Легендарна перехідна ланка між динозаврами й птахами: поєднував асиметричне махове пір'я крил із гострими зубами, кігтями на крилах і довгим кістлявим хвостом.",
    key_feature_en: "Feathered wings + teeth & bony tail",
    key_feature_uk: "Махові крила у поєднанні із зубами й хвостом",
    notable_genera: ["Archaeopteryx", "Anchiornis", "Confuciusornis", "Hesperornis", "Modern Birds (Aves)"],
    image_url: "/images/archaeopteryx.jpg",
    skeleton_image_url: "/images/archaeopteryx_fossil.jpg",
    featured: false,
    likes_count: 83,
  },
  {
    slug: "plateosaurus-engelhardti",
    name_en: "Plateosaurus",
    name_uk: "Платеозавр",
    scientific_name: "Plateosaurus engelhardti",
    clade_slug: "prosauropods",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Triassic",
    era_mya: "214–204 MYA",
    diet: "Herbivore",
    length_m: 8.0,
    height_m: 2.5,
    weight_kg: 1800,
    region_en: "Central Europe (Germany, Switzerland, France)",
    region_uk: "Центральна Європа (Німеччина, Швейцарія, Франція)",
    summary_en:
      "One of the earliest giant plant-eating dinosaurs of the Late Triassic. Unlike later four-legged sauropods, Plateosaurus walked strictly on two legs and grasped foliage with clawed hands.",
    summary_uk:
      "Один із перших великих травоїдних динозаврів пізнього тріасу. На відміну від пізніших чотириногих завроподів, ходив на двох ногах і пригинав гілки передніми лапами.",
    key_feature_en: "Early bipedal ancestor of giant sauropods",
    key_feature_uk: "Ранній двоногий предок гігантських завроподів",
    notable_genera: ["Plateosaurus", "Massospondylus", "Mussaurus", "Riojasaurus", "Lufengosaurus"],
    image_url: "/images/plateosaurus.png",
    skeleton_image_url: null,
    featured: false,
    likes_count: 45,
  },
  {
    slug: "diplodocus-carnegii",
    name_en: "Diplodocus",
    name_uk: "Диплодок",
    scientific_name: "Diplodocus carnegii",
    clade_slug: "diplodocoidea",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Jurassic",
    era_mya: "154–152 MYA",
    diet: "Herbivore",
    length_m: 26.0,
    height_m: 4.5,
    weight_kg: 14800,
    region_en: "Western United States",
    region_uk: "Захід США",
    summary_en:
      "A gracefully elongated Jurassic titan whose 80-vertebra tail tapered into a flexible whip, balancing a sweeping 6-metre neck used to graze wide swaths of low ferns and conifers.",
    summary_uk:
      "Граційно витягнутий юрський гігант, хвіст якого складався з 80 хребців і нагадував батіг, урівноважуючи 6-метрову шию для общипування папоротей і хвої.",
    key_feature_en: "26-metre length & flexible whip tail",
    key_feature_uk: "Довжина 26 м і гнучкий хвіст-батіг",
    notable_genera: ["Diplodocus", "Apatosaurus", "Brontosaurus", "Amargasaurus", "Nigersaurus"],
    image_url: "/images/diplodocus.jpg",
    skeleton_image_url: "/images/diplodocus_skeleton.jpg",
    featured: false,
    likes_count: 79,
  },
  {
    slug: "brachiosaurus-altithorax",
    name_en: "Brachiosaurus",
    name_uk: "Брахіозавр",
    scientific_name: "Brachiosaurus altithorax",
    clade_slug: "brachiosauridae",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Jurassic",
    era_mya: "154–150 MYA",
    diet: "Herbivore",
    length_m: 21.0,
    height_m: 12.5,
    weight_kg: 35000,
    region_en: "North America (Colorado, Utah)",
    region_uk: "Північна Америка (Колорадо, Юта)",
    summary_en:
      "Named 'arm lizard' for its towering forelimbs, Brachiosaurus had a giraffe-like sloping posture allowing it to browse coniferous treetops over 12 metres above the Jurassic forest floor.",
    summary_uk:
      "Названий «плечистим ящером» через довжелезні передні ноги, брахіозавр мав жирафоподібну поставу й діставав верхівки дерев на висоті понад 12 метрів.",
    key_feature_en: "Towering forelimbs & 12.5 m canopy reach",
    key_feature_uk: "Високі передні ноги й зріст до 12,5 м",
    notable_genera: ["Brachiosaurus", "Giraffatitan", "Camarasaurus", "Europasaurus"],
    image_url: "/images/brachiosaurus.jpg",
    skeleton_image_url: "/images/brachiosaurus_skeleton.jpg",
    featured: true,
    likes_count: 109,
  },
  {
    slug: "argentinosaurus-huinculensis",
    name_en: "Argentinosaurus",
    name_uk: "Аргентинозавр",
    scientific_name: "Argentinosaurus huinculensis",
    clade_slug: "titanosauria",
    dino_order: "Saurischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "96–92 MYA",
    diet: "Herbivore",
    length_m: 35.0,
    height_m: 7.3,
    weight_kg: 70000,
    region_en: "Neuquén Province, Argentina",
    region_uk: "Провінція Неукен, Аргентина",
    summary_en:
      "A strong contender for the largest terrestrial animal of all time. Single dorsal vertebrae exceed 1.5 metres in height, supporting a 70-tonne colossus as long as three city buses.",
    summary_uk:
      "Головний претендент на звання найбільшої наземної тварини всіх часів. Лише один його спинний хребець перевищував 1,5 м, підтримуючи 70-тонне тіло завдовжки як три автобуси.",
    key_feature_en: "70-tonne mass & 35 m colossal frame",
    key_feature_uk: "Маса до 70 тонн і довжина 35 м",
    notable_genera: ["Argentinosaurus", "Patagotitan", "Dreadnoughtus", "Saltasaurus", "Alamosaurus"],
    image_url: "/images/argentinosaurus.jpg",
    skeleton_image_url: null,
    featured: true,
    likes_count: 112,
  },
  {
    slug: "stegosaurus-stenops",
    name_en: "Stegosaurus",
    name_uk: "Стегозавр",
    scientific_name: "Stegosaurus stenops",
    clade_slug: "stegosauria",
    dino_order: "Ornithischia",
    is_dinosaur: true,
    period: "Jurassic",
    era_mya: "155–145 MYA",
    diet: "Herbivore",
    length_m: 9.0,
    height_m: 4.0,
    weight_kg: 4500,
    region_en: "Western North America & Portugal",
    region_uk: "Захід Північної Америки та Португалія",
    summary_en:
      "Instantly recognizable by 17 alternating kite-shaped dorsal plates and four metre-long tail spikes (the thagomizer) swung with lethal force against Jurassic predators like Allosaurus.",
    summary_uk:
      "Миттєво впізнаваний за 17 вертикальними ромбоподібними пластинами на спині та чотирма метровими шипами на хвості (тагомайзером) для захисту від аллозаврів.",
    key_feature_en: "17 dorsal plates & four-spiked thagomizer",
    key_feature_uk: "17 спинних пластин і 4 хвостові шипи",
    notable_genera: ["Stegosaurus", "Kentrosaurus", "Tuojiangosaurus", "Huayangosaurus", "Miragaia"],
    image_url: "/images/stegosaurus.png",
    skeleton_image_url: null,
    featured: true,
    likes_count: 98,
  },
  {
    slug: "ankylosaurus-magniventris",
    name_en: "Ankylosaurus",
    name_uk: "Анкілозавр",
    scientific_name: "Ankylosaurus magniventris",
    clade_slug: "ankylosauria",
    dino_order: "Ornithischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "68–66 MYA",
    diet: "Herbivore",
    length_m: 8.0,
    height_m: 1.7,
    weight_kg: 6000,
    region_en: "Western North America",
    region_uk: "Захід Північної Америки",
    summary_en:
      "A biological fortress plated from snout to tail in fused osteoderm armor—even across its eyelids—wielding a heavy bone tail club capable of shattering a Tyrannosaurus shinbone.",
    summary_uk:
      "Справжня біологічна фортеця, вкрита зрощеними кістяними щитками від морди до хвоста (навіть на повіках!), із важкою булавою, здатною зламати ногу тиранозавру.",
    key_feature_en: "Fused osteoderm armor & bone tail club",
    key_feature_uk: "Суцільна кістяна броня й хвостова булава",
    notable_genera: ["Ankylosaurus", "Euoplocephalus", "Borealopelta", "Edmontonia", "Nodosaurus"],
    image_url: "/images/ankylosaurus.png",
    skeleton_image_url: null,
    featured: false,
    likes_count: 104,
  },
  {
    slug: "iguanodon-bernissartensis",
    name_en: "Iguanodon",
    name_uk: "Ігуанодон",
    scientific_name: "Iguanodon bernissartensis",
    clade_slug: "iguanodontia",
    dino_order: "Ornithischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "126–122 MYA",
    diet: "Herbivore",
    length_m: 10.0,
    height_m: 3.0,
    weight_kg: 3200,
    region_en: "Western Europe (Belgium, UK, Germany)",
    region_uk: "Західна Європа (Бельгія, Велика Британія, Німеччина)",
    summary_en:
      "One of the very first dinosaurs ever named (1825). Its versatile five-fingered hand combined three weight-bearing hooves, a flexible pinky for grasping, and a dagger-like thumb spike.",
    summary_uk:
      "Один із перших науково описаних динозаврів (1825). Його п'ятипала кисть поєднувала опорні пальці, гнучкий мізинець для збирання листя та кинджалоподібний шип на великому пальці.",
    key_feature_en: "Multi-purpose hand with conical thumb spike",
    key_feature_uk: "Кинджалоподібний шип на великому пальці",
    notable_genera: ["Iguanodon", "Camptosaurus", "Ouranosaurus", "Muttaburrasaurus", "Hypsilophodon"],
    image_url: "/images/iguanodon.png",
    skeleton_image_url: "/images/iguanodon_skeleton.jpg",
    featured: false,
    likes_count: 63,
  },
  {
    slug: "parasaurolophus-walkeri",
    name_en: "Parasaurolophus",
    name_uk: "Паразауролоф",
    scientific_name: "Parasaurolophus walkeri",
    clade_slug: "hadrosauridae",
    dino_order: "Ornithischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "76–73 MYA",
    diet: "Herbivore",
    length_m: 9.5,
    height_m: 3.2,
    weight_kg: 2700,
    region_en: "Alberta (Canada) & Western USA",
    region_uk: "Альберта (Канада) та Захід США",
    summary_en:
      "A musical duck-billed hadrosaur whose sweeping 1.8-metre hollow cranial tube connected to its nasal passages, acting like a trombone to produce low-frequency herd calls heard kilometres away.",
    summary_uk:
      "Качкодзьобий гадрозавр із 1,8-метровим порожнистим трубчастим гребенем, з'єднаним із носовими ходами: він працював як тромбон для подачі низькочастотних сигналів стаду на кілометри.",
    key_feature_en: "1.8 m hollow acoustic resonating crest",
    key_feature_uk: "1,8-метровий порожнистий гребінь-резонатор",
    notable_genera: ["Parasaurolophus", "Edmontosaurus", "Corythosaurus", "Lambeosaurus", "Maiasaura"],
    image_url: "/images/parasaurolophus.png",
    skeleton_image_url: null,
    featured: false,
    likes_count: 88,
  },
  {
    slug: "triceratops-horridus",
    name_en: "Triceratops",
    name_uk: "Трицератопс",
    scientific_name: "Triceratops horridus",
    clade_slug: "ceratopsia",
    dino_order: "Ornithischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "68–66 MYA",
    diet: "Herbivore",
    length_m: 9.0,
    height_m: 3.0,
    weight_kg: 9000,
    region_en: "Western North America",
    region_uk: "Захід Північної Америки",
    summary_en:
      "Bearing one of the largest skulls of any land animal (up to 2.5 metres long), Triceratops defended itself from Tyrannosaurus using a solid bony frill and two metre-long brow horns.",
    summary_uk:
      "Власник одного з найбільших черепів серед наземних тварин (до 2,5 м завдовжки), трицератопс захищався від тиранозаврів суцільним кістяним коміром і парою метрових рогів.",
    key_feature_en: "2.5 m horned skull & solid neck frill",
    key_feature_uk: "2,5-метровий череп із трьома рогами й коміром",
    notable_genera: ["Triceratops", "Styracosaurus", "Torosaurus", "Pachyrhinosaurus", "Protoceratops", "Psittacosaurus"],
    image_url: "/images/triceratops.jpg",
    skeleton_image_url: "/images/triceratops_skeleton.jpg",
    featured: true,
    likes_count: 134,
  },
  {
    slug: "pachycephalosaurus-wyomingensis",
    name_en: "Pachycephalosaurus",
    name_uk: "Пахіцефалозавр",
    scientific_name: "Pachycephalosaurus wyomingensis",
    clade_slug: "pachycephalosauria",
    dino_order: "Ornithischia",
    is_dinosaur: true,
    period: "Cretaceous",
    era_mya: "68–66 MYA",
    diet: "Omnivore",
    length_m: 4.5,
    height_m: 1.8,
    weight_kg: 450,
    region_en: "Montana, South Dakota & Wyoming, USA",
    region_uk: "Монтана, Південна Дакота й Вайомінг, США",
    summary_en:
      "The largest dome-headed dinosaur, crowned by a solid 25 cm thick bony dome ringed with bony knobs and spikes—frequently showing healed bone lesions from intraspecific combat.",
    summary_uk:
      "Найбільший товстоголовий динозавр із суцільним 25-сантиметровим кістяним куполом на маківці, оточеним шипами; на скам'янілостях часто знаходять сліди загоєних турнірних травм.",
    key_feature_en: "25 cm solid-bone impact skull dome",
    key_feature_uk: "Суцільний кістяний купол завтовшки 25 см",
    notable_genera: ["Pachycephalosaurus", "Stegoceras", "Stygimoloch", "Homalocephale"],
    image_url: "/images/pachycephalosaurus.jpg",
    skeleton_image_url: null,
    featured: false,
    likes_count: 67,
  },
  // Non-dinosaur educational comparisons
  {
    slug: "pteranodon-longiceps",
    name_en: "Pteranodon (Not a Dinosaur)",
    name_uk: "Птеранодон (НЕ динозавр)",
    scientific_name: "Pteranodon longiceps",
    clade_slug: "non-dinosaurs",
    dino_order: "Non-Dinosaur",
    is_dinosaur: false,
    period: "Cretaceous",
    era_mya: "86–84 MYA",
    diet: "Piscivore",
    length_m: 6.2,
    height_m: 1.8,
    weight_kg: 35,
    region_en: "Western Interior Seaway (Kansas, USA)",
    region_uk: "Західне внутрішнє море (Канзас, США)",
    summary_en:
      "A giant flying reptile (pterosaur) with a 6+ metre wingspan supported by an elongated fourth finger. Pterosaurs were close cousins of dinosaurs, not dinosaurs themselves.",
    summary_uk:
      "Гігантська літаюча рептилія (птерозавр) із розмахом крил понад 6 м, утворених подовженим четвертим пальцем. Птерозаври — близькі родичі динозаврів, але окремий ряд.",
    key_feature_en: "Pterosaur — flying archosaur cousin, not Dinosauria",
    key_feature_uk: "Птерозавр — літаючий родич, а не динозавр",
    notable_genera: ["Pteranodon", "Quetzalcoatlus", "Pterodactylus", "Dimorphodon"],
    image_url: "/images/non_dino_pteranodon.jpg",
    skeleton_image_url: null,
    featured: false,
    likes_count: 58,
  },
  {
    slug: "mosasaurus-hoffmannii",
    name_en: "Mosasaurus (Not a Dinosaur)",
    name_uk: "Мозазавр (НЕ динозавр)",
    scientific_name: "Mosasaurus hoffmannii",
    clade_slug: "non-dinosaurs",
    dino_order: "Non-Dinosaur",
    is_dinosaur: false,
    period: "Cretaceous",
    era_mya: "70–66 MYA",
    diet: "Carnivore",
    length_m: 13.0,
    height_m: 2.2,
    weight_kg: 10000,
    region_en: "Atlantic Ocean & Western Europe",
    region_uk: "Атлантичний океан і Західна Європа",
    summary_en:
      "A colossal apex marine lizard closely related to modern monitor lizards and snakes. No true dinosaur ever evolved into a fully oceanic swimmer.",
    summary_uk:
      "Колосальна морська ящірка — близький родич сучасних варанів і змій. Жоден справжній динозавр ніколи не був повністю океанічною істотою.",
    key_feature_en: "Marine squamate lizard — not Dinosauria",
    key_feature_uk: "Морська ящірка (лускаті) — не динозавр",
    notable_genera: ["Mosasaurus", "Tylosaurus", "Plesiosaurus", "Ichthyosaurus"],
    image_url: "/images/non_dino_mosasaurus.jpg",
    skeleton_image_url: null,
    featured: false,
    likes_count: 71,
  },
  {
    slug: "dimetrodon-limbatus",
    name_en: "Dimetrodon (Not a Dinosaur)",
    name_uk: "Диметродон (НЕ динозавр)",
    scientific_name: "Dimetrodon limbatus",
    clade_slug: "non-dinosaurs",
    dino_order: "Non-Dinosaur",
    is_dinosaur: false,
    period: "Permian",
    era_mya: "295–272 MYA",
    diet: "Carnivore",
    length_m: 3.5,
    height_m: 1.5,
    weight_kg: 250,
    region_en: "North America & Europe",
    region_uk: "Північна Америка та Європа",
    summary_en:
      "Often sold in dinosaur toy sets, Dimetrodon actually went extinct 40 million years BEFORE the first dinosaurs appeared—and as a synapsid, it is more closely related to mammals (including humans)!",
    summary_uk:
      "Часто потрапляє до наборів іграшок із динозаврами, проте вимер за 40 млн років ДО появи перших динозаврів! Як синапсид, диметродон ближчий родич ссавців і людей, ніж динозаврів.",
    key_feature_en: "Permian synapsid — closer to mammals than dinosaurs",
    key_feature_uk: "Пермський синапсид — ближчий до ссавців",
    notable_genera: ["Dimetrodon", "Edaphosaurus", "Gorgonops"],
    image_url: "/images/non_dino_dimetrodon.jpg",
    skeleton_image_url: null,
    featured: false,
    likes_count: 49,
  },
];

const INITIAL_NOTES = [
  {
    slug: "tyrannosaurus-rex",
    author_name: "Dr. Olena Kovalenko",
    note_text:
      "Holotype specimen CM 9380 was excavated in Montana in 1902 by Barnum Brown and remains on display at the Carnegie Museum of Natural History.",
  },
  {
    slug: "archaeopteryx-lithographica",
    author_name: "Paleo Archive",
    note_text:
      "Берлінський екземпляр зберіг виняткові відбитки махових пер у зольнгофенському вапняку — один із найважливіших доказів еволюції птахів від тероподів.",
  },
  {
    slug: "ankylosaurus-magniventris",
    author_name: "Field Curator",
    note_text:
      "Біомеханічне моделювання показує, що удар хвостової булави анкілозавра створював силу, достатню для перелому кісток великих хижаків.",
  },
];

async function seed() {
  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  });
  const client = await pool.connect();

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    await client.query("BEGIN");
    await client.query(schemaSql);

    const cladeIdBySlug = new Map();
    for (const c of CLADES) {
      const res = await client.query(
        `INSERT INTO clades (
          slug, name_en, name_uk, dino_order,
          parent_group_en, parent_group_uk,
          description_en, description_uk, era_span, sort_order
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        ON CONFLICT (slug) DO UPDATE SET
          name_en = EXCLUDED.name_en,
          name_uk = EXCLUDED.name_uk,
          dino_order = EXCLUDED.dino_order,
          parent_group_en = EXCLUDED.parent_group_en,
          parent_group_uk = EXCLUDED.parent_group_uk,
          description_en = EXCLUDED.description_en,
          description_uk = EXCLUDED.description_uk,
          era_span = EXCLUDED.era_span,
          sort_order = EXCLUDED.sort_order
        RETURNING id`,
        [
          c.slug,
          c.name_en,
          c.name_uk,
          c.dino_order,
          c.parent_group_en,
          c.parent_group_uk,
          c.description_en,
          c.description_uk,
          c.era_span,
          c.sort_order,
        ]
      );
      cladeIdBySlug.set(c.slug, res.rows[0].id);
    }

    const dinoIdBySlug = new Map();
    for (const d of DINOSAURS) {
      const cladeId = cladeIdBySlug.get(d.clade_slug);
      const res = await client.query(
        `INSERT INTO dinosaurs (
          slug, name_en, name_uk, scientific_name, clade_id, dino_order, is_dinosaur,
          period, era_mya, diet, length_m, height_m, weight_kg,
          region_en, region_uk, summary_en, summary_uk,
          key_feature_en, key_feature_uk, notable_genera,
          image_url, skeleton_image_url, featured, likes_count
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,
          $8,$9,$10,$11,$12,$13,
          $14,$15,$16,$17,
          $18,$19,$20,
          $21,$22,$23,$24
        )
        ON CONFLICT (slug) DO UPDATE SET
          name_en = EXCLUDED.name_en,
          name_uk = EXCLUDED.name_uk,
          scientific_name = EXCLUDED.scientific_name,
          clade_id = EXCLUDED.clade_id,
          dino_order = EXCLUDED.dino_order,
          is_dinosaur = EXCLUDED.is_dinosaur,
          period = EXCLUDED.period,
          era_mya = EXCLUDED.era_mya,
          diet = EXCLUDED.diet,
          length_m = EXCLUDED.length_m,
          height_m = EXCLUDED.height_m,
          weight_kg = EXCLUDED.weight_kg,
          region_en = EXCLUDED.region_en,
          region_uk = EXCLUDED.region_uk,
          summary_en = EXCLUDED.summary_en,
          summary_uk = EXCLUDED.summary_uk,
          key_feature_en = EXCLUDED.key_feature_en,
          key_feature_uk = EXCLUDED.key_feature_uk,
          notable_genera = EXCLUDED.notable_genera,
          image_url = EXCLUDED.image_url,
          skeleton_image_url = EXCLUDED.skeleton_image_url,
          featured = EXCLUDED.featured
        RETURNING id`,
        [
          d.slug,
          d.name_en,
          d.name_uk,
          d.scientific_name,
          cladeId,
          d.dino_order,
          d.is_dinosaur,
          d.period,
          d.era_mya,
          d.diet,
          d.length_m,
          d.height_m,
          d.weight_kg,
          d.region_en,
          d.region_uk,
          d.summary_en,
          d.summary_uk,
          d.key_feature_en,
          d.key_feature_uk,
          d.notable_genera,
          d.image_url,
          d.skeleton_image_url,
          d.featured,
          d.likes_count,
        ]
      );
      dinoIdBySlug.set(d.slug, res.rows[0].id);
    }

    const existingNotes = await client.query("SELECT COUNT(*)::int AS cnt FROM specimen_notes");
    if (existingNotes.rows[0].cnt === 0) {
      for (const n of INITIAL_NOTES) {
        const dinoId = dinoIdBySlug.get(n.slug);
        if (dinoId) {
          await client.query(
            `INSERT INTO specimen_notes (dinosaur_id, author_name, note_text) VALUES ($1, $2, $3)`,
            [dinoId, n.author_name, n.note_text]
          );
        }
      }
    }

    await client.query("COMMIT");
    console.log(`Seeded ${CLADES.length} clades, ${DINOSAURS.length} specimens, and initial notes into PostgreSQL.`);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Seed error:", err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
