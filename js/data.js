/* Wheel of Fate — database.
   Everything the wheels can land on lives here. Rows are pipe-separated so the
   lists stay easy to read and extend:

   RACES    name | weight | category | STR VIT AGI INT MAG HEA CHA LUK | (optional) look for the portrait
   CLASSES  name | weight | favoured stats | trained stats | neglected stats | kit
   TALENTS  name | weight | potential multiplier (blank = by rarity) | % bonuses
   ORIGINS  name | weight | flat bonuses

   Weight = how often it comes up (100 = very common, 1 = almost never).
   Human is the yardstick: every base stat is 10. */
(function (root) {
  const STATS = ['STR', 'VIT', 'AGI', 'INT', 'MAG', 'HEA', 'CHA', 'LUK'];
  const STAT_INFO = {
    STR: { name: 'Strength', icon: '⚔️', color: '#ff6b5e' },
    VIT: { name: 'Vitality', icon: '❤️', color: '#ff8f4a' },
    AGI: { name: 'Agility', icon: '💨', color: '#f6d24a' },
    INT: { name: 'Intellect', icon: '🧠', color: '#6fd3ff' },
    MAG: { name: 'Magic', icon: '✨', color: '#a98bff' },
    HEA: { name: 'Healing', icon: '💚', color: '#5fe3a1' },
    CHA: { name: 'Charisma', icon: '👑', color: '#ff8fd0' },
    LUK: { name: 'Luck', icon: '🍀', color: '#9be564' },
  };

  const CATEGORIES = {
    Mortal: { icon: '🧝', color: '#c9b891', moral: 0, look: '' },
    Giantkin: { icon: '🗿', color: '#b08d6a', moral: 0, look: 'towering colossal figure' },
    Beastkin: { icon: '🐺', color: '#d99a4e', moral: 0, look: 'humanoid with animal features' },
    Dragon: { icon: '🐉', color: '#ff7043', moral: 0, look: 'draconic, scales and horns' },
    Celestial: { icon: '👼', color: '#ffe9a8', moral: 1, look: 'divine being with radiant feathered wings and a halo' },
    Fiend: { icon: '😈', color: '#e0445c', moral: -1, look: 'demonic being with horns and glowing eyes' },
    Undead: { icon: '💀', color: '#9fb4c7', moral: -1, look: 'undead, pale and deathly' },
    Beast: { icon: '🦄', color: '#7fd6c2', moral: 0, look: 'mythical creature given a heroic humanoid presence' },
    Aquatic: { icon: '🌊', color: '#4fb6e8', moral: 0, look: 'sea-dweller with fins and shimmering scales' },
    Construct: { icon: '⚙️', color: '#a7a9b8', moral: 0, look: 'artificial living construct' },
    Elemental: { icon: '🔥', color: '#ffb347', moral: 0, look: 'body made of living elemental energy' },
    Fey: { icon: '🧚', color: '#b6f09c', moral: 0, look: 'ethereal fey creature of the wild' },
    Cosmic: { icon: '🌌', color: '#9d7bff', moral: 0, look: 'otherworldly cosmic entity, body filled with stars' },
  };

  const RACES = `
Human|100|Mortal|10 10 10 10 10 10 10 10
Elf|90|Mortal|8 8 14 13 15 12 13 10
High Elf|35|Mortal|9 9 14 17 20 14 16 11
Dark Elf|35|Mortal|10 9 17 14 17 8 12 9|dark elf with obsidian skin and white hair
Wood Elf|60|Mortal|9 9 16 11 12 14 11 11
Dwarf|85|Mortal|14 16 7 11 6 9 8 10
Goblin|90|Mortal|6 6 13 8 5 5 4 12
Hobgoblin|50|Mortal|12 12 11 8 5 6 6 9
Orc|80|Mortal|17 16 9 6 4 6 6 8|green-skinned orc with tusks
Ogre|45|Giantkin|22 20 6 4 3 5 4 7
Half-Elf|65|Mortal|9 9 12 11 12 11 13 10
Half-Orc|65|Mortal|14 13 10 8 6 8 8 9
Halfling|70|Mortal|6 8 14 10 8 10 12 18
Gnome|55|Mortal|5 7 11 16 14 9 10 13
Amazon|25|Mortal|15 14 14 10 6 9 13 10|amazon warrior-born human
Giant|30|Giantkin|30 28 6 7 5 6 7 8
Titan|5|Giantkin|60 55 12 18 25 12 20 12
Cyclops|25|Giantkin|28 26 6 5 4 4 4 7
Troll|40|Giantkin|22 24 8 4 3 18 3 7
Frost Giant|12|Giantkin|34 32 7 8 14 6 8 8
Fire Giant|12|Giantkin|36 30 8 8 14 5 8 8
Jotunn|4|Giantkin|50 48 10 14 22 10 14 10|primeval jotunn giant covered in runes
Beastman|70|Beastkin|14 13 14 8 5 8 8 10
Werewolf|30|Beastkin|20 18 20 8 4 16 7 8
Catfolk|50|Beastkin|9 9 18 10 7 8 13 14|catfolk with cat ears and tail
Wolfkin|45|Beastkin|14 12 16 9 5 8 9 10|wolfkin with wolf ears and fangs
Foxkin|35|Beastkin|8 8 16 13 13 9 15 14|foxkin with fox ears and a bushy tail
Lizardfolk|50|Beastkin|13 14 11 8 6 12 6 9
Ratfolk|45|Beastkin|6 7 15 11 6 7 5 13
Rabbitfolk|40|Beastkin|6 7 20 10 7 10 13 20|rabbitfolk with long ears
Bearkin|30|Beastkin|20 20 8 8 4 9 8 9|burly bearkin
Tanuki|20|Beastkin|9 11 12 13 15 9 15 20|tanuki shapeshifter
Tengu|20|Beastkin|11 10 19 14 13 8 10 11|crow-winged tengu
Minotaur|30|Beastkin|24 22 9 6 3 6 5 8
Centaur|35|Beastkin|16 15 20 10 6 8 9 10
Harpy|35|Beastkin|8 8 20 7 8 6 9 10
Satyr|35|Beastkin|10 10 14 10 11 10 16 14
Kitsune|15|Beastkin|9 10 18 18 24 12 22 18|kitsune with several fox tails
Nekomata|10|Beastkin|10 10 20 15 20 10 16 16|twin-tailed nekomata cat spirit
Kobold|60|Dragon|6 6 13 9 7 5 5 11|small scaly kobold
Wyrmling|25|Dragon|14 13 12 8 10 7 8 11|young dragon wyrmling
Dragonborn|15|Dragon|18 17 11 11 12 8 12 10
Drake|18|Dragon|24 22 14 7 10 7 6 9
Wyvern|15|Dragon|26 22 20 6 8 6 5 9
Dragon|5|Dragon|45 42 22 20 30 12 20 12
Hydra|4|Dragon|48 60 12 10 14 40 6 10|many-headed hydra
Crystal Dragon|3|Dragon|42 55 18 24 40 18 22 14
Shadow Dragon|3|Dragon|44 38 30 24 40 8 16 12
Storm Dragon|3|Dragon|44 38 34 22 40 10 18 12
Frost Dragon|3|Dragon|46 44 20 22 38 10 18 12
Elder Dragon|2|Dragon|65 60 24 32 48 16 26 14
Celestial Serpent|2|Dragon|50 46 30 36 55 24 30 22|long eastern dragon coiling through clouds
Ancient Dragon|1|Dragon|85 80 26 45 65 20 30 16
Halo-Touched|25|Celestial|11 11 11 12 14 16 15 13|human with a faint halo and golden eyes
Cherub|15|Celestial|6 8 14 12 16 22 24 20
Angel|20|Celestial|14 14 16 14 18 20 18 13
Lightborn|15|Celestial|12 12 15 14 20 18 16 13|being of soft living light
Nephilim|12|Celestial|20 18 14 13 16 14 15 11|half-angel giant-blooded nephilim
Valkyrie|12|Celestial|22 20 20 13 14 16 17 13
Celestial|10|Celestial|18 18 16 18 24 20 20 14
Astral|10|Celestial|10 12 16 22 28 14 14 14|translucent astral being of starlight
Holy Spirit|8|Celestial|8 12 16 18 26 30 18 15
Fallen Angel|8|Celestial|20 18 20 18 26 8 20 8|fallen angel with black feathered wings and a cracked halo
Star Guardian|6|Celestial|24 26 18 18 26 20 18 15
Archangel|5|Celestial|30 28 26 22 34 32 28 16
Kirin|5|Celestial|22 22 28 24 30 30 24 24|sacred kirin with antlers and golden scales
Demigod|3|Celestial|40 38 28 22 30 20 30 20
Seraphim|2|Celestial|40 36 32 34 55 45 36 18|six-winged seraph wreathed in holy fire
Throne|2|Celestial|30 50 14 40 50 30 30 16|angelic throne, wheels of eyes and golden rings
Imp|55|Fiend|5 5 15 10 10 4 7 12
Hornblood|35|Fiend|10 10 12 12 14 7 14 10|tiefling-like human with horns and a tail
Demon|22|Fiend|18 16 14 12 18 5 12 8
Oni|20|Fiend|24 22 12 8 8 6 8 9
Hellhound|20|Fiend|18 15 20 5 8 5 4 8
Hellspawn|15|Fiend|16 14 16 9 14 4 6 7
Devil|12|Fiend|16 16 14 20 22 5 22 10
Succubus|12|Fiend|9 10 16 15 20 8 30 12
Incubus|12|Fiend|11 11 15 15 19 8 29 12
Infernal|8|Fiend|24 22 16 14 26 5 12 8
Rakshasa|6|Fiend|22 18 22 22 28 8 24 12|tiger-headed rakshasa sorcerer
Chaos Demon|5|Fiend|32 26 22 12 34 4 10 14
Abyssal|4|Fiend|36 40 16 18 36 6 8 8
Asura|3|Fiend|46 36 34 18 26 8 16 10|six-armed wrathful asura
Pit Fiend|3|Fiend|44 44 18 20 34 6 18 8
Demon Lord|2|Fiend|55 50 30 32 55 10 34 12
Skeleton|60|Undead|8 6 10 5 4 1 2 8
Zombie|55|Undead|12 16 4 2 2 2 1 6
Ghoul|40|Undead|13 13 13 5 4 4 2 7
Ghost|30|Undead|3 8 14 10 14 3 8 9
Mummy|20|Undead|16 20 6 12 16 4 6 6
Draugr|20|Undead|20 22 8 7 8 6 4 7
Jiangshi|18|Undead|16 18 10 4 8 6 2 7|hopping jiangshi with a paper talisman
Vampire|15|Undead|22 18 24 18 20 18 26 10
Wraith|15|Undead|6 10 18 12 20 2 4 8
Revenant|12|Undead|20 24 14 10 8 14 5 6
Banshee|12|Undead|5 9 16 12 24 3 10 7
Dullahan|8|Undead|26 24 20 12 16 5 10 8|headless dullahan knight
Death Knight|6|Undead|32 32 16 14 20 6 14 8
Lich|4|Undead|8 20 10 40 55 6 14 10
Bone Dragon|3|Undead|42 40 18 12 30 2 6 8
Vampire Lord|2|Undead|40 34 36 30 40 28 36 12
Yeti|18|Beast|24 24 10 6 4 8 5 9
Naga|15|Beast|18 16 16 14 18 10 14 10
Lamia|15|Beast|16 15 16 13 16 9 20 10
Arachne|12|Beast|14 13 18 15 14 8 12 9|arachne, half human half spider
Griffin|12|Beast|24 20 26 10 8 8 12 12
Pegasus|12|Beast|16 15 32 10 12 12 16 16
Chimera|10|Beast|28 26 18 6 14 8 4 8
Unicorn|8|Beast|16 16 26 16 24 36 24 22
Basilisk|8|Beast|24 24 12 8 22 6 2 8
Manticore|8|Beast|28 24 22 9 10 6 5 8
Gorgon|8|Beast|14 14 14 14 26 6 10 8|gorgon with living snakes for hair
Sphinx|6|Beast|24 24 16 36 30 12 20 14
Cerberus|5|Beast|36 34 24 8 14 6 4 8
Roc|5|Beast|34 28 30 7 8 6 6 10
Thunderbird|4|Beast|26 24 36 16 38 12 16 16
Phoenix|3|Beast|22 30 30 24 45 60 26 22
Fenrir Spawn|3|Beast|44 36 40 12 16 14 10 10|monstrous wolf of the end times
Nine-Tailed Fox|2|Beast|20 22 34 34 55 22 36 26
Behemoth|2|Beast|70 75 10 8 14 14 4 8
Merfolk|40|Aquatic|9 10 14 11 13 12 16 11
Kappa|25|Aquatic|12 13 12 11 11 14 7 11
Sharkfolk|20|Aquatic|20 17 17 6 4 7 5 8
Selkie|20|Aquatic|9 10 14 11 13 12 16 14
Siren|15|Aquatic|7 9 14 13 20 8 28 12
Deep One|10|Aquatic|16 18 10 16 20 8 3 7|abyssal fish-person from the deep
Krakenkin|6|Aquatic|30 30 14 16 18 14 6 9|humanoid with kraken tentacles
Sea Serpent|4|Aquatic|42 40 24 10 20 10 6 10
Leviathan|1|Aquatic|80 90 22 30 55 24 14 12
Slime|70|Construct|3 12 5 2 4 12 3 15|cute translucent slime creature
Puppet|30|Construct|8 8 13 6 6 2 8 8|living wooden marionette
Golem|25|Construct|22 28 4 3 3 2 2 6
Homunculus|20|Construct|6 7 10 18 16 10 8 9
Living Armor|20|Construct|18 24 9 5 6 2 4 7|empty suit of armor animated by a soul
Automaton|20|Construct|16 18 12 16 4 4 4 8
Gargoyle|20|Construct|18 22 14 7 8 4 4 8
Scarecrow|20|Construct|8 8 12 6 12 3 4 9|living scarecrow with burning eyes
Stone Guardian|15|Construct|24 30 5 6 8 3 4 7
Mimic|15|Construct|14 16 8 10 10 6 12 14|mimic, a treasure chest creature with teeth
Iron Golem|12|Construct|30 38 4 4 3 2 2 6
Arcane Construct|10|Construct|14 18 12 18 30 6 5 8
Clockwork Knight|10|Construct|20 22 14 14 5 4 8 8
Crystal Golem|8|Construct|24 34 5 8 22 6 6 8
Rune Colossus|2|Construct|60 80 6 14 34 6 6 8
Fire Elemental|15|Elemental|16 12 16 9 26 4 8 9
Water Elemental|15|Elemental|12 14 14 10 24 16 10 10
Earth Elemental|15|Elemental|20 24 6 8 18 8 6 9
Wind Elemental|15|Elemental|9 9 26 10 24 8 10 12
Nature Spirit|15|Elemental|9 13 12 13 22 24 14 13
Ice Elemental|12|Elemental|13 15 12 11 25 8 9 9
Lightning Elemental|10|Elemental|14 10 30 10 28 4 9 10
Shadow Elemental|10|Elemental|12 11 22 11 26 4 6 8
Light Elemental|10|Elemental|11 12 20 12 26 16 14 12
Metal Elemental|10|Elemental|22 26 8 9 16 4 5 8
Sand Wraith|10|Elemental|13 13 18 9 20 5 5 9
Djinn|6|Elemental|16 16 20 22 38 14 22 22
Efreet|5|Elemental|26 22 18 18 34 8 18 12
Tempest Spirit|4|Elemental|20 18 36 16 40 10 14 12
Magma Lord|3|Elemental|40 38 12 14 40 6 12 8
Pixie|45|Fey|2 3 20 9 15 12 15 20
Fairy|40|Fey|3 4 18 11 18 16 16 18
Sprite|35|Fey|3 4 22 9 16 10 12 16
Dryad|25|Fey|7 11 11 13 18 22 17 12
Mandrake|25|Fey|5 8 6 8 14 18 5 10|walking mandrake root creature
Myconid|25|Fey|8 12 6 10 12 16 6 11|mushroom person
Nymph|20|Fey|6 9 13 12 18 18 26 14
Changeling|20|Fey|9 9 13 14 14 8 18 12
Spriggan|15|Fey|16 16 12 8 16 12 5 10
Redcap|15|Fey|16 12 15 7 8 4 3 7|murderous redcap goblin fey
Leprechaun|12|Fey|5 7 15 13 15 8 14 40
Treant|12|Fey|26 34 3 14 16 20 8 9
Alraune|12|Fey|10 13 9 12 18 16 22 10|alraune, a woman blooming from a giant flower
Yuki-onna|8|Fey|9 10 15 14 26 8 22 10|pale snow spirit in a white kimono
Archfey|2|Fey|20 22 30 36 60 30 44 26
Doppelganger|12|Cosmic|11 11 13 15 12 8 20 12|faceless shapeshifter
Moonchild|8|Cosmic|10 11 15 18 28 18 20 18|silver-haired child of the moon
Flesh Amalgam|8|Cosmic|28 36 8 4 10 20 1 6|shifting mass of flesh and eyes
Dream Walker|6|Cosmic|8 10 18 24 36 16 20 18
Mindeater|6|Cosmic|10 12 12 40 36 6 8 9|tentacle-faced psychic horror
Voidborn|5|Cosmic|26 26 24 26 45 8 10 10|silhouette of pure void with white eyes
Gazer|5|Cosmic|8 20 10 30 44 6 6 9|floating many-eyed orb
Sunforged|5|Cosmic|28 26 18 16 30 16 20 14|being of molten gold and sunlight
Starborn|4|Cosmic|22 22 22 24 40 20 24 22
Dimension Walker|3|Cosmic|18 18 40 30 46 12 16 20
Time Weaver|2|Cosmic|16 20 50 50 65 20 22 26
Eldritch Horror|2|Cosmic|55 60 18 50 70 6 1 8
Star Whale|2|Cosmic|60 90 16 30 44 30 24 22
Primordial|1|Cosmic|90 90 40 60 90 40 40 20
Ancient One|1|Cosmic|60 70 20 95 95 30 30 16
Reality Bender|1|Cosmic|24 30 30 70 100 26 26 24
Cosmic Entity|1|Cosmic|80 85 40 80 100 40 36 24
World Soul|1|Cosmic|50 120 14 70 90 100 50 30`;

  const CLASSES = `
Villager|100||||farm
Warrior|100|STR VIT|AGI|MAG|blade
Knight|90|VIT STR|CHA|MAG|guard
Mage|90|MAG INT||STR VIT|arcane
Archer|85|AGI|LUK INT|VIT|bow
Assassin|80|AGI|LUK STR|VIT HEA|stealth
Adventurer|80||STR AGI LUK||blade
Farmer|80|VIT|STR|MAG INT|farm
Thief|70|AGI LUK||VIT|rogue
Spearman|70|STR AGI|VIT|MAG|polearm
Priest|70|HEA|MAG CHA|STR|holy
Hunter|70|AGI|STR LUK|MAG|bow
Rogue|65|AGI|LUK CHA|VIT|rogue
Monk|60|AGI STR|HEA VIT|MAG|martial
Brawler|60|STR|VIT AGI|MAG INT|martial
Merchant|60|CHA LUK|INT|STR|trade
Scout|60|AGI|LUK|STR|rogue
Mercenary|60|STR|AGI VIT|CHA|blade
Miner|60|STR VIT|LUK|CHA MAG|farm
Fisherman|60|LUK VIT||MAG|farm
Berserker|55|STR|VIT|INT HEA|heavy
Blacksmith|55|STR VIT|INT|MAG AGI|craft
Cleric|55|HEA VIT|MAG|AGI|holy
Lumberjack|55|STR|VIT|INT MAG|heavy
Paladin|50|VIT HEA|STR CHA|AGI|holy
Guardian|50|VIT|STR HEA|AGI|guard
Explorer|50|AGI LUK|VIT||rogue
Tracker|50|AGI INT||CHA|bow
Chef|50|HEA LUK|CHA|STR|kitchen
Scholar|50|INT|MAG|STR VIT|mind
Ranger|50|AGI|HEA STR||bow
Herbalist|50|HEA|INT|STR|medic
Sailor|50|VIT AGI|LUK|MAG|rogue
Doctor|45|HEA INT||STR|medic
Lancer|45|STR AGI|VIT|MAG|polearm
Teacher|45|INT CHA||STR|mind
Bard|45|CHA|LUK MAG|STR|song
Nurse|45|HEA CHA||STR|medic
Sorcerer|45|MAG|CHA|STR|arcane
Samurai|40|STR AGI|VIT|MAG|blade
Ninja|40|AGI|INT LUK|VIT|stealth
Druid|40|MAG HEA|INT|STR|nature
Alchemist|40|INT|HEA MAG|STR|craft
Musician|40|CHA|AGI LUK|STR|song
Dancer|40|AGI CHA||STR|song
Beggar|40|LUK||STR VIT CHA|trade
Necromancer|35|MAG INT||HEA CHA|dark
Gunslinger|35|AGI LUK|INT|MAG|gun
Elementalist|35|MAG|INT AGI|STR|arcane
Engineer|35|INT|LUK|MAG|craft
Pirate|35|AGI LUK|STR|HEA|gun
Gladiator|35|STR|VIT AGI|INT|heavy
Cultist|35|MAG||CHA HEA LUK|dark
Shaman|35|MAG HEA|||nature
Witch|35|MAG|INT LUK|STR|dark
Bodyguard|35|VIT|STR AGI|MAG|guard
Librarian|35|INT|MAG|STR AGI|mind
Templar|30|VIT STR|HEA|LUK|holy
Bishop|30|HEA MAG|CHA INT|STR|holy
Beast Tamer|30|CHA|AGI VIT|MAG|beast
Enchanter|30|MAG CHA|INT|STR|arcane
Treasure Hunter|30|LUK AGI|||rogue
Gambler|30|LUK|CHA|VIT HEA|trade
Bounty Hunter|30|AGI STR|INT||gun
Summoner|25|MAG CHA|INT|STR|arcane
Inventor|25|INT LUK||STR|craft
Captain|25|CHA STR|INT|MAG|rule
Diplomat|25|CHA INT||STR|mind
Warlock|25|MAG|CHA|HEA|dark
Illusionist|25|MAG INT|CHA|STR|arcane
Jester|25|LUK AGI CHA||VIT|song
Pyromancer|25|MAG|STR|HEA|arcane
Cryomancer|25|MAG|VIT|AGI|arcane
Gravekeeper|25|VIT|MAG|CHA|dark
Dark Knight|20|STR VIT|MAG|HEA|dark
Spellblade|20|STR MAG|AGI|HEA|blade
Battle Mage|20|MAG VIT|STR|LUK|arcane
Executioner|20|STR|VIT|CHA HEA|heavy
Royal Guard|20|VIT STR|||guard
Astrologer|20|INT LUK|MAG|STR|mind
Detective|20|INT|AGI LUK||mind
Spy|20|AGI CHA INT||VIT|stealth
Crusader|20|STR VIT|HEA|INT|holy
Exorcist|20|HEA MAG|AGI||holy
Witch Doctor|20|HEA MAG||CHA|nature
Artificer|20|INT MAG||STR|craft
Geomancer|20|MAG VIT||AGI|nature
Tax Collector|20|CHA INT||LUK|trade
Shadow Assassin|18|AGI|MAG LUK|VIT|stealth
Blood Mage|18|MAG VIT|INT|CHA|dark
Rune Master|18|INT MAG||AGI|arcane
Commander|15|CHA INT|STR||rule
Judge|15|INT CHA||AGI|mind
Monster Slayer|15|STR AGI|VIT||heavy
Treasure Keeper|15|VIT LUK|INT||guard
Surgeon|15|HEA INT AGI||STR|medic
Battle Maid|15|AGI|STR CHA||stealth
Inquisitor|15|INT STR|MAG|HEA|holy
Storm Caller|15|MAG AGI||VIT|arcane
Puppeteer|15|INT AGI|MAG|STR|dark
Idol|15|CHA|LUK AGI|STR|song
Champion|12|STR VIT|AGI||blade
Oracle|12|INT LUK|MAG|STR|mind
Demon Hunter|12|AGI STR|LUK||gun
Spirit Walker|12|MAG HEA|AGI|STR|nature
Plague Doctor|12|HEA INT|MAG|CHA|medic
Vampire Hunter|12|AGI INT|STR||gun
Cultivator|10|STR VIT MAG|AGI INT||martial
General|8|CHA INT STR|VIT||rule
Saint|8|HEA CHA|MAG LUK|STR|holy
Arena Master|8|STR CHA|VIT||heavy
Guild Master|8|CHA INT|STR||rule
Dream Walker|8|MAG INT|LUK|STR|cosmic
Mad Scientist|8|INT|LUK MAG|HEA CHA|craft
Dragon Slayer|6|STR VIT|AGI||heavy
Prophet|6|INT CHA LUK|MAG|STR|holy
Dragon Rider|6|STR CHA|AGI VIT||polearm
Hero|5|STR VIT AGI|CHA LUK||blade
Chronomancer|5|MAG AGI INT||STR|cosmic
Void Walker|5|MAG AGI||HEA|cosmic
Soul Reaper|5|STR MAG|AGI|HEA|dark
Dimension Traveler|5|AGI MAG|LUK||cosmic
King|4|CHA|INT LUK|AGI|rule
Star Knight|4|STR MAG VIT|||cosmic
Archmage|4|MAG INT||STR|arcane
Sword Saint|3|STR AGI|INT||blade
Cosmic Mage|3|MAG INT|||cosmic
Miracle Worker|3|HEA|MAG LUK||medic
Emperor|2|CHA INT|VIT LUK||rule
World Guardian|2|VIT HEA STR|MAG||guard
Demon King|1|STR MAG CHA||HEA|dark
Reality Weaver|1|MAG INT|LUK||cosmic
Fate Weaver|1|LUK MAG INT|||cosmic
Origin Keeper|1|INT VIT MAG|||cosmic
Infinity Knight|1|STR VIT AGI|MAG||cosmic
Universe Breaker|1|STR MAG||HEA|cosmic
World Creator|1|MAG HEA INT|CHA||cosmic
Chaos Lord|1|STR MAG LUK|||dark
Order Lord|1|VIT INT CHA|||holy
Celestial Monarch|1|CHA HEA MAG|||holy
Void Emperor|1|MAG CHA STR||HEA|cosmic
Primordial King|1|STR VIT CHA|||rule
Absolute Being|0.5|STR VIT AGI INT MAG HEA CHA LUK|||cosmic
Creator|0.5|MAG HEA INT CHA LUK|STR VIT AGI||cosmic
Beyond Reality|0.3|STR VIT AGI INT MAG HEA CHA LUK|||cosmic`;

  const TALENTS = `
Average|100|1|
Below Average|90|0.85|
Above Average|90|1.1|
Gifted|70|1.2|
Adaptive|60|1.1|VIT+10
Talentless|50|0.7|
Background Character|45|0.8|LUK+25
Genius|45|1.35|INT+20
Quick Learner|45|1.15|
Jack of All Trades|40|1.15|
Late Bloomer|35|0.9|LUK+40
Prodigy|30|1.5|
Unbreakable Will|30||VIT+40
Lucky|30||LUK+100
Iron Stomach|30||VIT+25
Unlucky|25||LUK-60
Sword Genius|25||STR+40 AGI+20
Magic Genius|25||MAG+60
Battle Genius|25||STR+25 AGI+25 VIT+15
Strategic Genius|25||INT+60
Thick Skull|25||VIT+50 INT-30
Glutton|25||VIT+45 AGI-20
Animal Friend|25||CHA+25 HEA+15
Green Thumb|25||HEA+35
Cooking Talent|25||HEA+30 LUK+15
Music Talent|25||CHA+40
Hawk Eye|22||AGI+20 LUK+20
Inventive Mind|20||INT+40 LUK+15
Mana Deficiency|20||MAG-70 STR+15
Iron Body|20||VIT+60
Swift Body|20||AGI+60
Fire Affinity|20||MAG+25 STR+15
Water Affinity|20||MAG+20 HEA+20
Earth Affinity|20||VIT+35
Wind Affinity|20||AGI+35
Healer's Hands|20||HEA+80
Giant's Strength|20||STR+70
Night Owl|20||AGI+20 MAG+20
Silver Spoon|20||CHA+25 LUK+25
Golden Tongue|18||CHA+50 LUK+10
Perfect Balance|18||AGI+30 STR+10
Sixth Sense|18||LUK+30 INT+20
Beast Instinct|18||AGI+25 STR+25 INT-10
Lightning Affinity|16||AGI+25 MAG+20
Ice Affinity|16||MAG+25 VIT+10
Light Affinity|16||HEA+30 MAG+15
Dark Affinity|16||MAG+35
Shadow Affinity|16||AGI+25 MAG+20
Monster Talent|15|1.75|
Perfect Memory|15||INT+50
Blessed|15||HEA+30 LUK+30
Cursed|15||LUK-40 MAG+40
Glass Cannon|15||STR+60 MAG+60 VIT-50
Berserk Gene|15||STR+60 INT-30 HEA-10
Poison Affinity|14||INT+15 MAG+20
Metal Affinity|14||VIT+25 STR+15
Wood Affinity|14||HEA+25 VIT+15
Sound Affinity|14||CHA+30 MAG+10
Third Eye|14||INT+35 MAG+25
Regeneration|14||HEA+70 VIT+20
Mana Overflow|12||MAG+90
Gravity Affinity|12||STR+25 MAG+25
Blood Affinity|12||VIT+30 MAG+20
Spirit Affinity|12||HEA+25 MAG+25
Dream Affinity|12||MAG+30 LUK+15
Soul Affinity|12||MAG+40
Rune Affinity|12||INT+25 MAG+20
Storm Affinity|12||AGI+30 MAG+25
Crystal Affinity|12||VIT+25 MAG+25
Moon Affinity|12||MAG+30 AGI+15
Star Affinity|10||MAG+30 LUK+25
Life Affinity|10||HEA+60
Death Affinity|10||MAG+45 HEA-30
Twin Souls|10||MAG+40 INT+20
Alchemy Talent|20||INT+25 HEA+25
Smithing Talent|20||STR+20 VIT+15 INT+10
Archery Talent|20||AGI+40
Sword Talent|20||STR+25 AGI+10
Spear Talent|20||STR+20 AGI+15
Axe Talent|20||STR+35
Dagger Talent|20||AGI+30 LUK+10
Hammer Talent|20||STR+30 VIT+10
Staff Talent|20||MAG+30
Shield Talent|20||VIT+40
Dual Wield Talent|15||AGI+25 STR+15
Unarmed Talent|18||STR+20 AGI+20
Leadership|18||CHA+50
Charisma|18||CHA+70
Fearless|20||STR+15 VIT+15
Calm Mind|20||INT+25 HEA+10
Battle Trance|15||STR+35 INT-15
Perfect Focus|15||INT+20 AGI+20
Stealth Expert|18||AGI+35
Survival Expert|20||VIT+30 HEA+15
Negotiator|18||CHA+40 INT+15
Explorer|20||AGI+15 LUK+25
Plot Armor|8||LUK+80 VIT+30
Peerless|8|2|
Dragon Heart|8||STR+40 VIT+40 MAG+20
Demon Blood|8||STR+35 MAG+35 HEA-30
Angel's Blessing|8||HEA+50 CHA+30
Nature's Child|10||HEA+40 MAG+15
Phoenix Soul|5||HEA+100 VIT+20
Void Affinity|5||MAG+50
Time Affinity|4||AGI+50 MAG+25
Space Affinity|4||MAG+40 AGI+20
Chaos Affinity|5||MAG+45 LUK+20
Order Affinity|5||VIT+25 INT+25
Chosen One|5|2.3|LUK+50
King's Aura|5|1.4|CHA+80
Main Character Energy|4|1.9|CHA+40
World's Blessing|4|1.6|
Conqueror's Aura|3|1.5|STR+30 CHA+50
Hero's Destiny|3|1.7|STR+20 CHA+20
Villain's Destiny|3|1.7|MAG+20 CHA+20
World Walker|3|1.5|AGI+30
God's Blessing|2|1.8|HEA+40
Demon King's Blessing|2|1.8|MAG+40
Reality Walker|2|1.8|MAG+40
Fate's Chosen|2|2|LUK+150
Perfect Being|1|2.6|
Absolute Genius|1|2.6|INT+100
Primordial Instinct|1|2.6|STR+50 AGI+50
Cosmic Soul|1|2.8|MAG+60
Beyond Limits|1|2.8|
Infinite Potential|1|3|
Origin Talent|1|3|
Universal Blessing|1|3|
Creator's Blessing|0.5|3.5|
Beyond Reality|0.3|4|`;

  const ORIGINS = `
Farmer Family|80|VIT+3 STR+2
Hunter Family|60|AGI+3 LUK+1
Fisherman Family|50|VIT+2 LUK+3
Blacksmith Family|45|STR+3 VIT+2
Innkeeper Family|45|CHA+3 HEA+1
Tailor Family|45|AGI+2 CHA+2
Carpenter Family|45|STR+2 INT+2
Miner Family|45|STR+3 VIT+3
Slums|45|AGI+3 LUK+2 CHA-1
Merchant Family|40|CHA+3 LUK+3
Mountain Village|40|VIT+3 STR+2
Forest Village|40|AGI+3 HEA+2
Orphan|35|LUK+2 AGI+2
Nomadic Tribe|35|AGI+3 VIT+2
Adventurer Guild|35|STR+2 AGI+2 LUK+1
Priest Family|30|HEA+4 CHA+1
Desert Tribe|30|VIT+4 AGI+1
Island Tribe|30|AGI+2 VIT+2 LUK+1
Snow Village|30|VIT+4
Traveling Caravan|30|CHA+2 LUK+3
Nomad Caravan|30|AGI+2 VIT+3
Tavern Kitchen|30|HEA+2 CHA+2 LUK+1
Scholar Family|25|INT+5
Refugee|25|VIT+2 AGI+2
Mercenary Camp|25|STR+3 AGI+2
Military Camp|25|STR+3 VIT+3
Goblin Warren|25|AGI+3 LUK+3 CHA-2
Knight Family|20|STR+3 VIT+3
Slave|20|VIT+4 STR+2 CHA-2
Pirate Crew|20|AGI+3 LUK+3
Doctor Family|20|HEA+5 INT+3
Explorer Family|20|AGI+3 LUK+3
Rebel Camp|20|STR+2 CHA+3
War Refugee Camp|20|VIT+3 LUK+1
Circus|20|AGI+4 CHA+3
Wandering Bard Troupe|20|CHA+5
Border Fortress|20|VIT+4 STR+2
Noble Family|15|CHA+5 INT+3
Mage Family|15|MAG+5 INT+2
Prisoner|15|VIT+3 STR+2 LUK-2
Bandit Camp|15|STR+2 AGI+3 CHA-1
Monster Hunter Family|15|STR+4 AGI+3
Alchemist Family|15|INT+4 HEA+3
Magic Academy|15|MAG+5 INT+3
Treasure Hunter Family|15|LUK+5 AGI+2
Volcanic Village|15|VIT+3 STR+3
Battlefield|15|STR+4 VIT+4 HEA-1
Sword School|15|STR+4 AGI+3
Unknown|15|LUK+6
Ruined City|15|AGI+3 LUK+2
Thieves' Guild|15|AGI+5 LUK+3
Lighthouse|15|INT+3 VIT+2
Hidden Village|12|AGI+4 MAG+2
Temple Guardian|12|VIT+4 HEA+3
Martial Sect|12|STR+4 AGI+4
Beast Tamer Clan|12|CHA+4 AGI+3
Abandoned Temple|12|HEA+3 MAG+3
Mystic Swamp|12|MAG+4 HEA+2
Gladiator Pit|12|STR+5 VIT+3
Dwarven Forge|12|STR+4 VIT+4
Ancient Clan|10|MAG+4 INT+3
Holy Order|10|HEA+5 VIT+2
Ancient Library|10|INT+7
Royal Guard Family|10|VIT+5 STR+3
Underground Kingdom|10|VIT+4 INT+3
Ancient Ruins|10|INT+4 LUK+3
Cursed Village|10|MAG+5 LUK-3
Hidden Monastery|10|HEA+3 AGI+3 INT+3
Rune Workshop|10|INT+5 MAG+3
Elementalist Clan|10|MAG+7
Crystal Cave|10|MAG+5 LUK+3
Haunted Mansion|10|MAG+4 INT+3 LUK-2
Witch's Hut|10|MAG+5 HEA+3
Raised by Wolves|10|AGI+5 STR+3 INT-2
Plague Town|10|VIT+5 HEA+4 LUK-3
Assassin Clan|8|AGI+6 LUK+2
Dragon Worshipper|8|MAG+4 STR+3
Demon Cult|8|MAG+6 HEA-2
Arena Champion Family|8|STR+5 VIT+3
Floating Island|8|AGI+4 MAG+3
Underwater Kingdom|8|AGI+3 MAG+3 HEA+2
Spirit Village|8|MAG+4 HEA+4
Sacred Forest|8|HEA+6 MAG+3
Royal Prison|8|VIT+4 INT+2 LUK-2
Magic Tower|8|MAG+8 INT+3
Ancient Battlefield|8|STR+5 VIT+4
Elven Court|8|CHA+5 MAG+4
Forgotten Kingdom|6|CHA+4 INT+4 LUK+2
Necropolis|6|MAG+7 INT+3 HEA-3
Clockwork City|6|INT+8
Failed Experiment|6|VIT+8 MAG+6 CHA-4
Royal Family|5|CHA+8 INT+3 LUK+3
Sky Kingdom|5|AGI+5 MAG+4 CHA+2
Forbidden Land|5|MAG+6 VIT+4
Demon Realm|5|MAG+8 STR+5 HEA-3
Lost Civilization|5|INT+8 MAG+4
Ancient Empire|5|CHA+6 INT+5
Eternal Glacier|5|VIT+7 MAG+4
Moon Kingdom|4|MAG+7 AGI+5 CHA+3
Sun Empire|4|STR+6 CHA+6 HEA+3
World Tree|3|HEA+10 MAG+6 VIT+4
Dragon Nest|3|STR+10 VIT+8
Heavenly Realm|3|HEA+10 CHA+6 MAG+4
Star Kingdom|3|MAG+8 LUK+6 INT+4
Dream Realm|3|MAG+9 LUK+6
Spirit Realm|3|MAG+8 HEA+8
Reincarnated Soul|3|INT+10 LUK+8
Abyss|2|MAG+12 STR+8 CHA-4
Void|2|MAG+14 INT+6
Dimension Gate|2|MAG+10 AGI+8
Chaos Realm|2|STR+8 MAG+10 LUK+5
Order Realm|2|VIT+10 INT+10
Raised by Dragons|2|STR+8 MAG+8
Summoned Hero|2|STR+6 VIT+6 AGI+6 INT+6 MAG+6 HEA+6 CHA+6 LUK+6
Fallen Star|2|MAG+10 LUK+10
Time Rift|1|AGI+15 INT+8
Cosmic Realm|1|MAG+16 INT+12
Primordial Realm|1|STR+15 VIT+15 MAG+10
Origin Realm|1|STR+10 VIT+10 AGI+10 INT+10 MAG+10 HEA+10 CHA+10 LUK+10
Fate's Sanctuary|1|LUK+25 MAG+8`;

  // name | weight | moral (-3 evil … +3 good) | % bonuses | adjective | look for the portrait
  const ALIGNMENTS = `
Neutral|70|0||Unbound|calm unreadable expression, balanced light and shadow
Honorable|45|1|VIT+10|Honorable|steady noble gaze, warm light
Wanderer|45|0|LUK+15|Wandering|free-spirited, wind-swept, distant gaze
Trickster|35|0|LUK+10 AGI+10|Cunning|sly smirk, mischievous eyes
Outlaw|30|-1|AGI+10|Lawless|scarred and defiant, harsh shadows
Hero|20|2|STR+10 CHA+10|Heroic|heroic and radiant, golden light breaking through clouds
Villain|20|-2|MAG+10 CHA+10|Villainous|menacing smile, crimson and black aura, ominous lighting
Tyrant|10|-2|STR+15 CHA+10 HEA-10|Tyrannical|cruel monarch presence, dark crown, crushing aura of dread
Saint|8|3|HEA+20 CHA+10|Saintly|serene and merciful, soft divine glow, halo of light
Calamity|4|-3|STR+20 MAG+20 HEA-30|Apocalyptic|world-ending evil, burning red eyes, sky tearing apart behind them`;

  // weapons / signature moves / portrait outfit per class kit
  const KITS = {
    blade: { weapons: ['Longsword', 'Katana', 'Greatsword', 'Twin Sabers', 'Bastard Sword'], moves: ['Crescent Slash', 'Thousand Cuts', 'Sky-Splitting Strike', 'Final Edge'], look: 'battle-worn armor, sword in hand' },
    polearm: { weapons: ['War Spear', 'Halberd', 'Dragon Lance', 'Glaive'], moves: ['Piercing Comet', 'Hundred Thrusts', 'Heaven Piercer'], look: 'light armor, long spear held ready' },
    heavy: { weapons: ['Great Axe', 'War Hammer', 'Executioner Blade', 'Spiked Maul'], moves: ['Meteor Cleave', 'Earthshatter', 'Blood Frenzy', 'Titan Breaker'], look: 'massive weapon over the shoulder, furs and scars' },
    guard: { weapons: ['Tower Shield & Mace', 'Kite Shield & Sword', 'Bulwark Shield'], moves: ['Unbreakable Wall', 'Aegis Stance', 'Last Bastion'], look: 'heavy plate armor and a great shield' },
    bow: { weapons: ['Longbow', 'Recurve Bow', 'Heavy Crossbow', 'Moonbow'], moves: ['Rain of Arrows', 'Heartseeker Shot', 'Falcon Volley'], look: 'hooded cloak, bow drawn' },
    stealth: { weapons: ['Twin Daggers', 'Shadow Kunai', 'Hidden Blade', 'Garrote Wire'], moves: ['Silent Kill', 'Shadow Step', 'Death Blossom'], look: 'dark hooded leathers, half-hidden in shadow' },
    rogue: { weapons: ['Short Sword', 'Lockpick & Dagger', 'Grappling Hook', 'Sling'], moves: ['Lucky Break', 'Vanishing Act', 'Dirty Trick'], look: "traveler's gear with many pouches" },
    arcane: { weapons: ['Arcane Staff', 'Spell Tome', 'Crystal Orb', 'Rune Wand'], moves: ['Arcane Cataclysm', 'Mana Storm', 'Seven-Circle Spell', 'Elemental Burst'], look: 'flowing mage robes, spell circles glowing around the hands' },
    dark: { weapons: ['Bone Staff', 'Cursed Blade', 'Soul Lantern', 'Blood Grimoire'], moves: ['Soul Harvest', 'Army of the Dead', 'Abyssal Curse', 'Night Eternal'], look: 'black robes and dark armor, cursed energy coiling around' },
    holy: { weapons: ['Sacred Mace', 'Holy Scripture', 'Staff of Dawn', 'Blessed Sword'], moves: ['Divine Judgement', 'Sanctuary', 'Miracle of Light', 'Heavenly Hymn'], look: 'white and gold vestments, holy symbol shining' },
    nature: { weapons: ['Living Wood Staff', 'Totem', 'Thorn Whip', 'Spirit Mask'], moves: ['Wrath of the Wild', 'Spirit Call', 'Verdant Rebirth'], look: 'robes of leaves, bone charms and feathers' },
    martial: { weapons: ['Bare Fists', 'Iron Knuckles', 'Bo Staff', 'Prayer Beads'], moves: ['Hundred Fist Barrage', 'Dragon Palm', 'One-Inch Punch', 'Inner Gate Release'], look: 'martial arts garb, fists wrapped, fighting stance' },
    gun: { weapons: ['Twin Revolvers', 'Flintlock Pistols', 'Long Rifle', 'Hand Cannon'], moves: ['Fan the Hammer', 'Dead-Eye Shot', 'Bullet Waltz'], look: 'long coat and wide-brimmed hat, firearm drawn' },
    craft: { weapons: ['Forge Hammer', 'Wrench of Wonders', 'Flask Bandolier', 'Mechanical Gauntlet'], moves: ['Masterwork', 'Volatile Concoction', 'Clockwork Swarm'], look: 'leather apron and goggles, tools and contraptions' },
    medic: { weapons: ['Scalpel Set', "Healer's Satchel", 'Staff of Asclepius', 'Syringe Lance'], moves: ['Mending Touch', 'Miracle Surgery', 'Pulse of Life', 'Panacea'], look: "healer's coat with a satchel of medicines, hands glowing with soft healing light" },
    mind: { weapons: ['Quill & Tome', 'Gavel', 'Star Chart', 'Monocle of Truth'], moves: ['Perfect Deduction', 'Words of Power', 'Grand Strategy'], look: 'scholarly robes, books and scrolls, knowing eyes' },
    song: { weapons: ['Enchanted Lute', 'War Fans', 'Silver Flute', 'Ribbon Blades'], moves: ['Encore of Heroes', 'Dance of Blades', 'Siren Ballad'], look: 'flamboyant performer costume, mid-performance' },
    trade: { weapons: ['Coin Purse', 'Loaded Dice', 'Abacus', 'Walking Cane'], moves: ['Golden Deal', 'All In', "Fortune's Favor"], look: 'fine or ragged clothes, coins glinting' },
    rule: { weapons: ['Royal Scepter', "Sovereign's Blade", 'War Banner', 'Crown of Command'], moves: ['Royal Decree', "Conqueror's March", 'Kneel'], look: 'ornate regalia, crown and mantle, commanding posture on a throne' },
    beast: { weapons: ['Taming Whip', 'Beast Horn', 'Falconer Glove'], moves: ['Call of the Pack', 'Primal Bond', 'Stampede'], look: 'rugged hides, a loyal beast companion at their side' },
    farm: { weapons: ['Pitchfork', 'Rusty Hoe', 'Pickaxe', 'Fishing Rod', 'Frying Pan'], moves: ['Honest Work', 'Harvest Swing', "Villager's Resolve"], look: 'simple homespun clothes, humble tools' },
    kitchen: { weapons: ['Cleaver', 'Cast-Iron Pan', 'Ladle of Plenty'], moves: ['Feast of Champions', 'Secret Recipe', 'Flambé'], look: "chef's apron, steaming magical dish" },
    cosmic: { weapons: ['Blade of Stars', 'Orb of Eternity', 'Thread of Fate', 'Void Scepter'], moves: ['Big Bang', 'Rewrite Reality', 'Event Horizon', 'End of Time'], look: 'robes woven from galaxies, reality bending around them' },
  };

  const ELEMENTS = {
    fire: { adj: 'Blazing', color: '#ff6a3d', aura: 'wreathed in roaring flames' },
    water: { adj: 'Tidal', color: '#4fa8ff', aura: 'swirling ribbons of water' },
    earth: { adj: 'Stonebound', color: '#b58a52', aura: 'floating shards of rock' },
    wind: { adj: 'Gale', color: '#9ff0d8', aura: 'spiralling wind and leaves' },
    lightning: { adj: 'Thunderous', color: '#ffe45c', aura: 'crackling arcs of lightning' },
    ice: { adj: 'Frozen', color: '#a8e4ff', aura: 'drifting frost and ice crystals' },
    light: { adj: 'Radiant', color: '#fff1b0', aura: 'beams of holy golden light' },
    dark: { adj: 'Umbral', color: '#8b5cf6', aura: 'coiling black and violet shadows' },
    nature: { adj: 'Verdant', color: '#77dd77', aura: 'blooming vines and glowing spores' },
    void: { adj: 'Void', color: '#6b5bff', aura: 'tears of starless void' },
    time: { adj: 'Timeless', color: '#e8c87a', aura: 'ghostly clock gears and frozen moments' },
    chaos: { adj: 'Chaotic', color: '#ff4fa3', aura: 'warping prismatic chaos energy' },
    blood: { adj: 'Crimson', color: '#d7263d', aura: 'floating ribbons of blood' },
    spirit: { adj: 'Spectral', color: '#9be8ff', aura: 'drifting ghostly spirits' },
    metal: { adj: 'Ironclad', color: '#c0c6d4', aura: 'orbiting blades of steel' },
    poison: { adj: 'Venomous', color: '#a4e04a', aura: 'toxic green mist' },
    star: { adj: 'Astral', color: '#c9b6ff', aura: 'constellations and stardust' },
    none: { adj: '', color: '#e8c87a', aura: '' },
  };

  // [maximum weight for the tier, name, colour]
  const RARITIES = [
    { key: 'common', name: 'Common', min: 50, color: '#aab0bd' },
    { key: 'uncommon', name: 'Uncommon', min: 25, color: '#5fe38a' },
    { key: 'rare', name: 'Rare', min: 12, color: '#4fa8ff' },
    { key: 'epic', name: 'Epic', min: 5, color: '#b97bff' },
    { key: 'legendary', name: 'Legendary', min: 2, color: '#ffb52e' },
    { key: 'mythic', name: 'Mythic', min: 0, color: '#ff4d6d' },
  ];

  // total power → rank
  const RANKS = [
    { key: 'F', min: 0, title: 'Fodder', color: '#8a8f9c' },
    { key: 'E', min: 100, title: 'Commoner', color: '#b9a48c' },
    { key: 'D', min: 135, title: 'Adept', color: '#7fd18b' },
    { key: 'C', min: 175, title: 'Veteran', color: '#5fc6e8' },
    { key: 'B', min: 235, title: 'Elite', color: '#5c8dff' },
    { key: 'A', min: 310, title: 'Champion', color: '#b97bff' },
    { key: 'S', min: 440, title: 'Legend', color: '#ffb52e' },
    { key: 'SS', min: 640, title: 'Calamity', color: '#ff7a3d' },
    { key: 'SSS', min: 950, title: 'Demigod', color: '#ff4d6d' },
    { key: 'EX', min: 1500, title: 'World-Ender', color: '#ff3df2' },
    { key: 'Ω', min: 3000, title: 'Beyond Fate', color: '#ffffff' },
  ];

  const rows = (s) => s.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()));
  const list = (s) => (s ? s.split(/\s+/).filter(Boolean) : []);
  const bonus = (s) => {
    const out = {};
    list(s).forEach((t) => {
      const m = /^([A-Z]{3})([+-]\d+)$/.exec(t);
      if (m) out[m[1]] = +m[2];
    });
    return out;
  };

  root.WOF_DATA = {
    STATS, STAT_INFO, CATEGORIES, KITS, ELEMENTS, RARITIES, RANKS,
    races: rows(RACES).map(([name, w, cat, st, look]) => {
      const v = st.split(/\s+/).map(Number);
      const stats = {};
      STATS.forEach((k, i) => (stats[k] = v[i]));
      return { name, weight: +w, cat, stats, look: look || '' };
    }),
    classes: rows(CLASSES).map(([name, w, p, s, n, kit]) => ({ name, weight: +w, primary: list(p), secondary: list(s), weak: list(n), kit })),
    talents: rows(TALENTS).map(([name, w, pot, b]) => ({ name, weight: +w, potential: pot ? +pot : null, bonus: bonus(b) })),
    origins: rows(ORIGINS).map(([name, w, b]) => ({ name, weight: +w, bonus: bonus(b) })),
    alignments: rows(ALIGNMENTS).map(([name, w, moral, b, adj, look]) => ({ name, weight: +w, moral: +moral, bonus: bonus(b), adj, look })),
  };
})(typeof window !== 'undefined' ? window : globalThis);
