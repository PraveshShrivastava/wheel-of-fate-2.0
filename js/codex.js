/* Wheel of Fate 2.0 — the expanded Codex. Data only: no rules and no drawing in this file.
   Add a row to any table and the generator, the Codex screen and the battle stage pick it up.
   Every entry gets an id made from its name (see slug below); saved characters store ids.

   Stat keys: STR VIT AGI INT MAG HEA CHA LUK. "tags" always come from the shared vocabulary in
   anime-schema.js, because the anime matcher, the ability picker and the battle stage all read them. */
(function (root) {
  const slug = (s) => s.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const rows = (s) => s.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()));
  const words = (s) => (s ? s.split(/\s+/).filter(Boolean) : []);
  const bonus = (s) => { const o = {}, w = words(s); for (let i = 0; i < w.length; i += 2) o[w[i]] = +w[i + 1]; return o; };

  // ---------- magic affinities ----------
  // id | name | colour | beats | loses to | element used by the portrait aura | scene adjective | sky (top, bottom) | particles | description
  const AFFINITIES = rows(`
fire|Fire|#ff6a3d|ice nature metal|water earth|fire|Burning|#2a0a06 #a8321a|embers|Heat, hunger and sudden endings.
water|Water|#4fa8ff|fire earth|lightning ice nature|water|Drowned|#06162e #1f6aa8|rain|Patient, shapeless, impossible to hold.
earth|Earth|#b58a52|lightning fire|water nature wind|earth|Stonebound|#1c140c #7a5a34|dust|Weight, endurance and old bones of the world.
wind|Wind|#9ff0d8|earth sound|fire ice|wind|Windswept|#0c2026 #4f9e96|leaves|Freedom that cuts when it hurries.
lightning|Lightning|#ffe45c|water metal|earth crystal|lightning|Storm-Torn|#0a0c24 #4a4a8c|bolts|The fastest answer to any question.
ice|Ice|#a8e4ff|water wind|fire sun|ice|Frozen|#06142a #6fb6d8|snow|Stillness made sharp.
light|Light|#fff1b0|dark shadow death|illusion void|light|Radiant|#2a2410 #e8c66a|motes|Revelation, mercy and judgement.
dark|Darkness|#8b5cf6|light life|sun order|dark|Benighted|#07040f #3a1f6e|wisps|What remains when every lamp is out.
nature|Nature|#77dd77|water earth|fire poison metal|nature|Overgrown|#06180c #2f7a44|leaves|Growth that never asks permission.
void|Void|#6b5bff|light order space|chaos soul|void|Hollow|#020208 #241a5c|rift|The nothing between things.
time|Time|#e8c87a|life death|void chaos|time|Timeless|#0c0a1a #6a5a2c|clock|Every moment, laid out like cards.
chaos|Chaos|#ff4fa3|order time void|light life|chaos|Unravelled|#1a0418 #8a2468|prism|Rules, politely ignored.
blood|Blood|#d7263d|life nature|light ice|blood|Crimson|#160306 #7a1422|embers|Life as currency.
spirit|Soul|#9be8ff|void death|dark blood|spirit|Haunted|#06121a #3a7a8c|wisps|The self beneath the flesh.
metal|Metal|#c0c6d4|nature crystal|fire lightning|metal|Ironbound|#0e1014 #5a6270|sparks|Will, hammered into an edge.
poison|Poison|#a4e04a|nature life|metal fire|poison|Blighted|#0a1204 #4a6a1c|spores|Slow certainty.
star|Star|#c9b6ff|dark void|gravity time|star|Starlit|#04041a #2c2a7a|stars|Distant fire and long patience.
space|Space|#7a8cff|time gravity|void chaos|void|Fractured|#03031a #1c2a8c|rift|Distance is only an opinion.
gravity|Gravity|#9a7cc8|star wind|space light|void|Crushing|#080612 #3c2c5c|dust|Everything falls toward something.
death|Death|#7a8a8c|life nature|light time|dark|Deathly|#060808 #2c3a3c|wisps|The one appointment nobody misses.
life|Life|#ffd0e0|death poison|dark blood|nature|Blooming|#1a0c14 #b85a7c|petals|Stubborn, bright and everywhere.
order|Order|#e8e0c8|chaos dark|void illusion|light|Lawbound|#14140e #8c8466|motes|The comfort and the cage of rules.
shadow|Shadow|#5a4a8c|illusion sound|light sun|dark|Shadowed|#040308 #2a2048|wisps|The shape darkness takes when it learns to move.
illusion|Illusion|#e89cff|light order|soul sound|chaos|Mirrored|#120618 #7a3c8c|prism|Truth, rearranged.
sound|Sound|#ffb870|illusion crystal|wind void|wind|Resonant|#1a1006 #9c6a2c|motes|The world answers when called correctly.
crystal|Crystal|#b0f0f0|lightning light|sound metal|ice|Crystalline|#06161a #3c8c9c|sparks|Perfect structure, perfectly brittle.
moon|Moon|#c8d4ff|illusion water|sun|star|Moonlit|#060a1e #3a4a8c|stars|Borrowed light and quiet tides.
sun|Sun|#ffc64a|ice dark shadow moon|water|light|Sunlit|#2a1604 #e8963a|motes|The first fire, and the proudest.
`).map(([id, name, color, beats, loses, element, adj, sky, particles, desc]) => ({ id, name, color, beats: words(beats), loses: words(loses), element, adj, sky: words(sky), particles, desc }));

  // two affinities that become something new when one soul holds both
  const HYBRIDS = rows(`
fire water|Steam
fire earth|Magma
wind lightning|Tempest
fire ice|Frostfire
sun moon|Eclipse
light dark|Twilight
life death|Samsara
order chaos|Paradox
water ice|Glacier
nature poison|Rot
star void|Abyssal Sky
blood shadow|Night Vein
time space|Continuum
light sun|Daybreak
dark death|Oblivion
`).map(([pair, name]) => ({ pair: words(pair), name }));

  // ---------- abilities ----------
  // name | category | weight | battle kind | effect drawn in battle | tags | description | limitation
  // kinds: strike barrage nuke drain guard heal control buff evade summon  +  passives: regen adapt growth luck
  // effects: slash thrust smash punch arrow bullet bolt beam burst summon shadow heal shield vanish drain song time gravity luck aura
  const ABILITIES = rows(`
Regeneration|Body|30|regen|heal|regen durability|Wounds close in moments.|Severed limbs take days; fire and holy wounds heal slowly.
Iron Body|Body|45|guard|shield|durability strength|Skin hardens like tempered steel.|Slows movement while active.
Berserk Rage|Body|40|buff|aura|strength willpower|Pain becomes fuel; every wound makes the next blow heavier.|Cannot tell friend from foe at its peak.
Limit Break|Body|14|nuke|punch|strength willpower aura|Removes the body's safety locks for one impossible strike.|Tears muscle; unusable twice in a row.
Afterimage Step|Body|35|evade|vanish|speed illusion|Moves so fast that a copy lingers behind.|Straight lines only.
Thousand-Hand Barrage|Body|25|barrage|punch|fist speed|A storm of strikes too quick to count.|Leaves the user winded.
Adaptation|Body|6|adapt|aura|growth durability|The body learns from whatever fails to kill it.|Must survive the first hit.
Beast Instinct|Body|40|evade|vanish|beast sense|Danger is felt a heartbeat before it arrives.|Useless against attacks made without intent.
Giant's Grip|Body|30|strike|smash|strength|Crushing strength far beyond the frame that holds it.|Clumsy with delicate work.
Immortality|Body|1.5|regen|heal|immortal regen|Death simply does not take.|Pain, sealing and imprisonment still work perfectly well.
Poison Blood|Body|22|drain|burst|poison blood|Their blood is venom to anything that tastes it.|Harms would-be healers too.
Dragon Scales|Body|12|guard|shield|dragon durability|Scales that shrug off steel and spell alike.|One reversed scale is a fatal weak point.
Crescent Severance|Weapon Art|40|strike|slash|sword precision|A single arc that cuts what it should not reach.|Needs a clean draw.
Dimension Slash|Weapon Art|5|nuke|slash|sword space|Cuts the space the target is standing in.|Drains stamina enormously.
Twin Fang Dance|Weapon Art|30|barrage|slash|sword speed|Two blades crossing in a blur.|No defence while dancing.
Heaven-Piercing Thrust|Weapon Art|28|strike|thrust|spear precision|All force focused on one point.|Linear and easy to read once seen.
Earthsplitter|Weapon Art|28|strike|smash|axe strength earth|A blow that cracks the ground beneath the target.|Slow wind-up.
Bulwark|Weapon Art|35|guard|shield|shield durability|A stance no charge has broken.|Rooted in place.
Shield Counter|Weapon Art|22|evade|shield|shield tactics|Turns an enemy's force back on them.|Timing must be perfect.
Hawkeye|Weapon Art|35|strike|arrow|bow precision sense|Never misses what it can see.|Needs line of sight.
Arrow Rain|Weapon Art|25|barrage|arrow|bow|Looses a sky full of arrows.|Empties the quiver.
Ricochet Trick|Weapon Art|25|barrage|bullet|gun precision trickster|Every wall is another firing angle.|Wasted in open fields.
Mana Bullet|Weapon Art|20|strike|bullet|gun magic|Shots made of condensed mana.|Each round costs mana.
Weapon Mastery|Weapon Art|12|buff|aura|weaponmaster|Any weapon held becomes an old friend.|Master of all, specialist of none.
Elemental Burst|Magic|45|strike|bolt|magic|Raw affinity hurled as a projectile.|Predictable.
Grand Cataclysm|Magic|6|nuke|burst|magic explosion|A spell measured in city blocks.|Long chant; leaves the caster empty.
Chain Spell|Magic|25|barrage|bolt|magic lightning|One cast leaps from target to target.|Weakens with each jump.
Mana Barrier|Magic|40|guard|shield|barrier magic|A shell of solid mana.|Shatters under sustained pressure.
Mana Drain|Magic|18|drain|drain|absorb magic|Siphons power straight out of the opponent.|Requires contact or a tether.
Silent Casting|Magic|20|buff|aura|magic intellect|Spells without word or gesture.|Only for spells already mastered.
Flight|Magic|22|evade|vanish|flight wind|The freedom of the open sky.|Constant mana cost.
Spell Reflection|Magic|8|evade|shield|barrier copy|Returns a spell to its sender.|Physical blows pass straight through.
Frost Nova|Magic|22|control|burst|ice magic|Freezes everything in a ring.|Catches allies too.
Thunder Step|Magic|16|strike|bolt|lightning speed|Arrives as a lightning strike.|Hard to stop where intended.
Inferno Pillar|Magic|22|strike|burst|fire explosion|A column of fire erupting beneath the target.|Useless in rain or underwater.
Tidal Prison|Magic|18|control|burst|water seal|A sphere of water that holds and drowns.|Needs a water source for full power.
Stone Bastion|Magic|25|guard|shield|earth barrier|Walls of rock rise on command.|Immobile once raised.
Gale Blades|Magic|25|barrage|slash|wind speed|Invisible cutting winds.|Light; weak against armour.
Spatial Manipulation|Space-Time|3|evade|vanish|space teleport|Folds distance like paper.|Limited to places seen or remembered.
Time Manipulation|Space-Time|1.5|control|time|time|Slows, stops or rewinds a moment.|Seconds only; every use ages the user.
Future Sight|Space-Time|6|evade|time|time sense|Glimpses the next few seconds.|Shows what is likely, not what is certain.
Gravity Well|Space-Time|10|control|gravity|gravity|Multiplies weight until knees buckle.|Affects an area, not a person.
Blink|Space-Time|14|evade|vanish|teleport speed|Short-range teleportation.|Brief pause between jumps.
Pocket Dimension|Space-Time|10|buff|aura|space|A private storage space beyond the world.|Cannot hold the living.
Time Stop|Space-Time|0.8|nuke|time|time|The world halts; only the user moves.|A few heartbeats at most.
Meteor Call|Space-Time|4|nuke|burst|star gravity|Pulls a falling star onto the battlefield.|Not subtle. Not precise.
Shadow Manipulation|Dark Art|14|strike|shadow|shadow dark|Shadows become blades, hands and doors.|Powerless under total light.
Shadow Army|Dark Art|2|summon|shadow|shadow summon undead|Raises the fallen as loyal shadows.|Only those the user has defeated.
Soul Binding|Dark Art|8|control|shadow|soul seal|Chains a soul to an oath or an object.|The binder is bound by the terms as well.
Blood Manipulation|Dark Art|12|drain|slash|blood|Blood hardens into weapons and returns as life.|Costs the user's own blood first.
Cursed Eyes|Dark Art|8|control|beam|curse sense|A gaze that paralyses, petrifies or reveals.|Eye contact required; strains the sight.
Death Touch|Dark Art|3|nuke|shadow|death curse|Life withers under the palm.|Does nothing to what is already dead.
Raise Dead|Dark Art|14|summon|summon|undead summon death|Commands corpses to stand and fight.|Needs bodies, and they rot.
Fear Aura|Dark Art|25|control|aura|dark charisma|Dread pours off them like cold.|The fearless are unaffected.
Life Steal|Dark Art|16|drain|drain|absorb blood|Every wound dealt closes one of their own.|No effect on constructs or the undead.
Hex|Dark Art|28|control|shadow|curse magic|A small curse with patient, compounding misfortune.|Dispelled by holy rites.
Soul Sight|Dark Art|14|buff|aura|soul sense|Sees the true shape of a spirit.|Cannot be turned off.
Divine Protection|Divine|10|guard|shield|divine barrier|A god's hand turns blows aside.|Withdrawn the moment faith wavers.
Healing Light|Divine|40|heal|heal|heal light|Warm light that knits flesh.|Cannot restore what is lost entirely.
Resurrection|Divine|1.5|heal|heal|heal life divine|Calls a soul back across the river.|Once per person, and the price is steep.
Smite|Divine|28|strike|beam|light divine|Judgement delivered as a lance of light.|Weaker against the innocent.
Sanctuary|Divine|18|guard|shield|barrier light heal|Holy ground where violence falters.|Fixed in place.
Purify|Divine|25|heal|heal|light life|Burns away poison, curse and corruption.|Painful for those of dark blood.
Halo of Judgement|Divine|5|nuke|beam|divine light|A ring of light descending from heaven.|Only answers a righteous cause.
Blessing of Courage|Divine|30|buff|aura|charisma willpower|Allies stand taller and strike truer.|Fades with the user's own morale.
Beast Summon|Summoning|25|summon|summon|beast summon|Calls a bonded beast to fight.|The beast's wounds are shared.
Spirit Pact|Summoning|14|summon|summon|soul summon nature|A contract with an elemental spirit.|The spirit has its own opinions.
Familiar Link|Summoning|25|buff|aura|beast sense|Sees through a familiar's eyes.|Shared pain.
Thorn Garden|Summoning|22|control|burst|nature|Vines and thorns erupt and bind.|Slow on stone or metal.
Wild Shape|Summoning|12|buff|aura|transform beast nature|Takes the form of a great beast.|Speech is lost while changed.
Golem Craft|Summoning|12|summon|summon|earth puppet summon|Animates stone or scrap into a guardian.|Needs materials and time.
Swarm Call|Summoning|14|barrage|summon|beast poison|A cloud of stinging insects.|Fire scatters them.
Dragon Roar|Summoning|5|control|burst|dragon sound|A roar that flattens trees and courage alike.|Leaves the throat raw.
Monster Taming|Summoning|16|buff|aura|beast charisma|Wild things calm at their voice.|Will not work on the truly mindless.
Tactical Genius|Mind|22|buff|aura|tactics intellect|Sees a fight ten moves ahead.|Plans collapse against pure chaos.
Analysis Eye|Mind|22|buff|aura|intellect sense|Reads weaknesses at a glance.|Needs a few moments of observation.
Telepathy|Mind|12|control|beam|psychic|Speaks and listens mind to mind.|Strong wills shut it out.
Mind Break|Mind|5|control|beam|psychic curse|Shatters concentration and resolve.|Recoils on the user if resisted.
Illusion Weave|Mind|18|evade|vanish|illusion trickster|False images, sounds and scents.|Unravels on touch.
Battle Hymn|Mind|25|buff|song|sound charisma|A song that hardens allies' hearts.|The singer must keep singing.
Lullaby|Mind|16|control|song|sound illusion|A melody that drags eyelids shut.|The deafened are immune.
Commanding Presence|Mind|18|control|aura|leader charisma|A voice that makes soldiers kneel.|Equals and betters are unmoved.
Alchemy|Mind|25|strike|burst|alchemy tech|Transmutes matter and brews wonders.|Equivalent cost, always.
Trap Master|Mind|25|control|burst|tactics trickster|The battlefield is prepared before the enemy arrives.|Needs time to prepare.
Master Chef|Mind|30|heal|heal|heal life|Meals that restore body and spirit.|Requires ingredients and a fire.
Field Medicine|Mind|35|heal|heal|heal intellect|Stitches, splints and steady hands.|Works at the speed of medicine, not magic.
Merchant's Tongue|Mind|35|buff|luck|charisma luck|Everyone leaves the deal smiling; they profit most.|Useless on those who want nothing.
Copy Ability|Fate|2|buff|aura|copy growth|Reproduces a technique seen once.|Copies are weaker than the original.
Skill Absorption|Fate|1.5|drain|drain|absorb growth|Takes a power from the defeated.|Each stolen skill strains the soul.
Probability Manipulation|Fate|2|luck|luck|luck|Nudges chance; coins land as wished.|The debt comes due later.
Reality Manipulation|Fate|0.5|nuke|beam|void chaos|Edits what is true.|Small edits only; the world pushes back.
System Interface|Fate|3|buff|aura|growth tech|A private window of quests, levels and rewards.|Its quests cannot be refused without penalty.
Infinite Growth|Fate|1.5|growth|aura|growth willpower|No ceiling. Every battle leaves them stronger.|Starts weak; growth takes time.
Plot Armour|Fate|4|luck|luck|luck durability|Survives what should have killed them, somehow.|Never works when relied upon.
Second Wind|Fate|22|heal|heal|willpower regen|Rises once more when everything says stay down.|Once per fight.
Fate Severance|Fate|1|nuke|slash|void sword|Cuts the thread that ties an outcome to its cause.|Costs a memory each time.
Devour|Fate|3|drain|drain|absorb void|Consumes matter, magic and skills alike.|The hunger grows with every meal.
Transformation|Fate|8|buff|aura|transform strength|A second form with greater power.|Short duration; exhaustion follows.
Reflection|Fate|6|evade|shield|barrier copy|Returns harm to its source.|Only what strikes from the front.
Unyielding Will|Fate|22|guard|aura|willpower durability|Refuses to fall while something still needs protecting.|Holds nothing back for afterwards.
Lucky Star|Fate|14|luck|luck|luck star|Small miracles gather around them.|Cannot be aimed.
`).map(([name, category, weight, kind, fx, tags, desc, limit]) => ({ id: slug(name), name, category, weight: +weight, kind, fx, tags: words(tags), desc, limit }));

  // ---------- bloodlines ----------
  // name | weight | % stat bonuses | tags | description
  const BLOODLINES = rows(`
Common Blood|260|||No famous ancestor, no prophecy, no debts. A clean page.
Old Soldier's Line|40|VIT 8 STR 4|durability|Generations of spear-carriers who came home.
Hearthkeeper Line|40|HEA 8 CHA 4|heal|A family that always had one more bowl of soup.
Wanderer's Line|40|AGI 8 LUK 4|speed|Nobody in the family ever stayed where they were born.
Scribe's Line|36|INT 10|intellect|Ink in the veins and squints in the portraits.
Merchant Prince Line|30|CHA 8 LUK 6|charisma luck|Old money with older favours owed.
Giant-Blooded|18|STR 14 VIT 8 AGI -6|strength|A great-grandparent who ducked under doorways.
Fey-Touched|18|MAG 10 CHA 8 VIT -5|illusion nature|Somebody, once, accepted a gift they should not have.
Beast-Marked|18|AGI 10 STR 6 INT -4|beast sense|The moon tugs at them a little.
Stormborn|14|AGI 8 MAG 8|lightning wind|Born during a storm that the village still talks about.
Ashen Line|14|STR 8 MAG 8 HEA -6|fire|Descended from survivors of a city that burned.
Tidecaller Line|14|MAG 8 HEA 8|water|The sea returns what this family loses.
Stoneheart Line|14|VIT 16 AGI -6|earth durability|Slow to anger, slower to fall.
Frostvein|12|MAG 10 INT 6 CHA -4|ice|Cold hands, colder patience.
Oracle's Line|10|INT 8 LUK 12|sense time|They finish other people's sentences. It is unsettling.
Saint's Lineage|8|HEA 16 CHA 8|divine heal light|A canonised ancestor is watching, and expects things.
Hero's Descendant|8|STR 8 VIT 8 CHA 8|willpower leader|The statue in the capital has their nose.
Witch-Blood|8|MAG 16 LUK -6|curse magic|Power bought three generations ago; the interest is still due.
Vampiric Taint|7|STR 8 AGI 8 HEA -10|blood undead|Pale, charming, and never hungry at dinner.
Royal Blood|7|CHA 16 INT 6|leader charisma|A claim to a throne, and the enemies that come with it.
Demon-Sired|5|MAG 12 STR 12 CHA -6|demon dark|One parent signed the birth record in fire.
Angel-Kin|5|HEA 12 MAG 10 CHA 8|divine light|Feathers turn up in their bedding.
Dragon-Blooded|4|STR 14 VIT 12 MAG 8|dragon fire|Warm to the touch, greedy by nature.
Lich-Line|4|MAG 14 INT 10 VIT -8|death undead|The family founder is technically still alive.
Spirit-Bound|4|MAG 10 LUK 10|soul summon|An ancestor refuses to move on and gives constant advice.
Titan's Remnant|3|STR 18 VIT 18 AGI -8|strength durability|A sliver of the giants who shaped the mountains.
Starborn|3|MAG 14 LUK 12 INT 8|star|Fell from the sky as an infant, according to the midwife.
Phoenix Ember|2.5|HEA 20 VIT 10 MAG 8|fire regen life|Has died before. Did not care for it.
Shadow Sovereign's Line|2|MAG 16 AGI 12 CHA 8|shadow dark leader|Their shadow sometimes moves first.
Chronos Line|1.5|INT 14 AGI 14 LUK 10|time|Remembers conversations that have not happened yet.
World Tree Seed|1.5|HEA 18 VIT 14 MAG 10|nature life|Flowers open when they walk past.
Abyssal Heir|1.2|MAG 20 STR 14 HEA -10|void demon|Something below the world calls them "young master".
Primordial Blood|1|STR 12 VIT 12 AGI 12 INT 12 MAG 12|growth|Blood older than the gods, and it remembers.
Godseed|0.8|STR 15 VIT 15 MAG 15 CHA 15 LUK 15|divine growth|A dormant spark of divinity, waiting for a reason.
Nameless Line|0.6|LUK 40|luck trickster|Every record of this family has been erased. Fate cannot find them.
`).map(([name, weight, b, tags, desc]) => ({ id: slug(name), name, weight: +weight, bonus: bonus(b), tags: words(tags), desc }));

  // ---------- what a class kit means in 2.0 ----------
  // role, power source, basic attack effect, tags pulled toward, identity by rank bracket, class advancement, subclasses
  const KIT = {
    blade: { role: 'striker', source: 'Aura', fx: 'slash', tags: 'sword precision speed', identity: ['Sellsword', 'Blademaster', 'Sword Saint', 'Blade of Heaven'], path: ['Swordmaster', 'Sword Saint', 'Blade Sovereign'],
      subs: ['Duelist:one opponent, one perfect exchange', 'Iaido Adept:the fight ends on the draw', 'Twin-Blade:two swords and no guard', 'Greatsword Vanguard:reach, weight and momentum'] },
    polearm: { role: 'skirmisher', source: 'Aura', fx: 'thrust', tags: 'spear precision speed', identity: ['Spearhand', 'Lancer', 'Dragoon', 'Heaven-Piercing Lance'], path: ['Lancer', 'Dragoon', 'Spear Saint'],
      subs: ['Skirmisher:hit, withdraw, repeat', 'Dragoon:fights from the air', 'Phalanx Captain:the wall that advances', 'Glaive Dancer:sweeping circular forms'] },
    heavy: { role: 'striker', source: 'Fighting Spirit', fx: 'smash', tags: 'axe strength durability', identity: ['Brawler', 'Ravager', 'Warlord', 'Calamity in Human Shape'], path: ['Ravager', 'Warlord', 'Titan Breaker'],
      subs: ['Bloodrager:stronger the closer to death', 'Executioner:one blow, properly placed', 'Juggernaut:does not stop walking', 'Pit Champion:fights for the crowd'] },
    guard: { role: 'tank', source: 'Aura', fx: 'smash', tags: 'shield durability willpower', identity: ['Shieldbearer', 'Bulwark', 'Aegis', 'The Unfallen Wall'], path: ['Sentinel', 'Aegis Knight', 'Eternal Guardian'],
      subs: ['Oathkeeper:power from a sworn vow', 'Tower Guard:nothing gets past', 'Royal Shield:bodyguard to the crown', 'Bastion:protects many at once'] },
    bow: { role: 'skirmisher', source: 'Focus', fx: 'arrow', tags: 'bow precision sense', identity: ['Hunter', 'Marksman', 'Hawkeye', 'The Arrow That Cannot Miss'], path: ['Sharpshooter', 'Hawkeye', 'Star Piercer'],
      subs: ['Sniper:one arrow from very far away', 'Trapper:the forest fights for them', 'Storm Archer:volume over precision', 'Beast Stalker:hunts monsters for a living'] },
    stealth: { role: 'assassin', source: 'Killing Intent', fx: 'vanish', tags: 'stealth speed precision shadow', identity: ['Cutthroat', 'Shadowblade', 'Phantom', 'Death Unseen'], path: ['Shadowblade', 'Phantom', 'Nightlord'],
      subs: ['Poisoner:patience in a vial', 'Shadow Walker:arrives through darkness', 'Silent Blade:never heard, rarely seen', 'Infiltrator:wears other faces'] },
    rogue: { role: 'skirmisher', source: 'Wits', fx: 'slash', tags: 'trickster luck speed stealth', identity: ['Scoundrel', 'Trickster', 'Phantom Thief', 'Legend of the Underworld'], path: ['Trickster', 'Phantom Thief', 'King of Thieves'],
      subs: ['Swashbuckler:style as a weapon', 'Treasure Hunter:ruins, traps and maps', 'Con Artist:wins before the fight starts', 'Smuggler:knows every back road'] },
    arcane: { role: 'caster', source: 'Mana', fx: 'bolt', tags: 'magic intellect staff', identity: ['Apprentice', 'Magus', 'Archmage', 'Grand Magister'], path: ['Magus', 'Archmage', 'Grand Magister'],
      subs: ['Elementalist:one element, mastered', 'Spellblade:steel in one hand, spell in the other', 'Runesmith:magic written, not spoken', 'Battle Mage:casts while charging'] },
    dark: { role: 'summoner', source: 'Cursed Energy', fx: 'shadow', tags: 'dark curse summon undead shadow', identity: ['Hexer', 'Dread Caster', 'Lich-Touched', 'Shadow Monarch'], path: ['Dread Caster', 'High Necromancer', 'Lich King'],
      subs: ['Bonecaller:an army of the patient dead', 'Curse Weaver:slow misfortune', 'Soul Reaper:collects what is owed', 'Blood Mage:pays in red'] },
    holy: { role: 'support', source: 'Divine Grace', fx: 'beam', tags: 'divine light heal barrier', identity: ['Acolyte', 'Lightbearer', 'High Priest', 'Voice of Heaven'], path: ['Templar', 'High Priest', 'Living Saint'],
      subs: ['Crusader:faith with a mace', 'Oracle:hears what heaven says', 'Exorcist:banishes what should not be here', 'Confessor:heals the unseen wounds'] },
    nature: { role: 'controller', source: 'Spirit Pact', fx: 'burst', tags: 'nature summon heal beast', identity: ['Hedge Witch', 'Warden', 'Archdruid', 'Voice of the World Tree'], path: ['Warden', 'Archdruid', 'Avatar of the Wild'],
      subs: ['Shapeshifter:wears many skins', 'Stormcaller:asks the sky for favours', 'Grove Keeper:heals with root and leaf', 'Spirit Talker:the ancestors answer'] },
    martial: { role: 'striker', source: 'Ki', fx: 'punch', tags: 'fist speed strength willpower', identity: ['Disciple', 'Iron Fist', 'Grandmaster', 'Fist of the Heavens'], path: ['Iron Fist', 'Grandmaster', 'Martial Saint'],
      subs: ['Iron Body:the body is the armour', 'Drunken Fist:nobody can predict it', 'Pressure Point Adept:a touch is enough', 'Flowing Palm:redirects every blow'] },
    gun: { role: 'skirmisher', source: 'Alchemic Tech', fx: 'bullet', tags: 'gun precision tech', identity: ['Gunhand', 'Deadeye', 'Bullet Saint', 'The Last Shot'], path: ['Deadeye', 'Gunslinger Ace', 'Bullet Saint'],
      subs: ['Duelist:fastest draw wins', 'Spellslinger:enchanted rounds', 'Siege Gunner:bigger is better', 'Bounty Hunter:paid per head'] },
    craft: { role: 'controller', source: 'Alchemic Tech', fx: 'burst', tags: 'tech alchemy puppet intellect', identity: ['Tinkerer', 'Artificer', 'Master Artisan', 'Maker of Wonders'], path: ['Artificer', 'Grand Artisan', 'World Smith'],
      subs: ['Bombardier:problems solved loudly', 'Golemancer:builds their own army', 'Runeforger:weapons with names', 'Potioneer:a flask for everything'] },
    medic: { role: 'support', source: 'Life Force', fx: 'thrust', tags: 'heal intellect life poison', identity: ['Field Medic', 'Surgeon', 'Miracle Worker', 'Hand That Refuses Death'], path: ['Surgeon', 'Miracle Worker', 'Sage of Life'],
      subs: ['Combat Medic:heals under fire', 'Apothecary:herbs, tinctures, antidotes', 'Bone Setter:fixes what is broken', 'Plague Warden:knows every sickness'] },
    mind: { role: 'commander', source: 'Insight', fx: 'bolt', tags: 'intellect tactics psychic sense', identity: ['Scholar', 'Strategist', 'Grand Sage', 'The One Who Already Knew'], path: ['Strategist', 'Grand Sage', 'Omniscient'],
      subs: ['Tactician:wins on the map table', 'Lorekeeper:has read the answer', 'Detective:notices everything', 'Mentalist:plays the opponent, not the board'] },
    song: { role: 'support', source: 'Resonance', fx: 'song', tags: 'sound charisma illusion', identity: ['Street Performer', 'Spellsinger', 'Virtuoso', 'Song That Moves the World'], path: ['Spellsinger', 'Virtuoso', 'Muse Incarnate'],
      subs: ['War Drummer:sets the pace of armies', 'Blade Dancer:performance with edges', 'Enchanter:songs that bind', 'Storyteller:history as a weapon'] },
    trade: { role: 'wildcard', source: 'Fortune', fx: 'luck', tags: 'luck charisma trickster', identity: ['Peddler', 'Dealmaker', 'Merchant Prince', 'Hand Behind Every Throne'], path: ['Dealmaker', 'Merchant Prince', 'Sovereign of Coin'],
      subs: ['Gambler:lets the dice decide', 'Broker:knows who owes whom', 'Caravan Master:moves anything anywhere', 'Auctioneer:sets the price of legends'] },
    rule: { role: 'commander', source: 'Sovereign Will', fx: 'summon', tags: 'leader charisma tactics', identity: ['Petty Lord', 'Warleader', 'Conqueror', 'Emperor of All Under Heaven'], path: ['Warleader', 'Conqueror', 'Eternal Sovereign'],
      subs: ['Tyrant:rules by fear', 'Philosopher King:rules by reason', 'War Monarch:leads from the front', 'Puppet Master:rules from behind'] },
    beast: { role: 'summoner', source: 'Primal Bond', fx: 'summon', tags: 'beast summon sense', identity: ['Kennel Hand', 'Beastmaster', 'Monster Lord', 'King of Beasts'], path: ['Beastmaster', 'Monster Lord', 'King of Beasts'],
      subs: ['Falconer:eyes in the sky', 'Wyvern Rider:bonded to a great mount', 'Pack Leader:fights as one of many', 'Monster Breeder:raises terrors from the egg'] },
    farm: { role: 'tank', source: 'Stubbornness', fx: 'smash', tags: 'durability willpower luck', identity: ['Commoner', 'Local Legend', 'Folk Hero', 'The Villager Who Would Not Lose'], path: ['Veteran Hand', 'Folk Hero', 'Legend of the Fields'],
      subs: ['Old Hand:forty years of the same swing', 'Jack of Trades:can fix anything', 'Homesteader:defends what is theirs', 'Deep Miner:afraid of nothing underground'] },
    kitchen: { role: 'support', source: 'Life Force', fx: 'slash', tags: 'heal fire precision', identity: ['Line Cook', 'Head Chef', 'Gourmet Sage', 'God of the Kitchen'], path: ['Head Chef', 'Gourmet Sage', 'Divine Chef'],
      subs: ['Monster Butcher:everything is an ingredient', 'Spice Alchemist:flavour as magic', 'Camp Cook:feeds an army from a pot', 'Pastry Saint:joy, baked'] },
    cosmic: { role: 'caster', source: 'Aether', fx: 'beam', tags: 'void star time space', identity: ['Stargazer', 'Fate Reader', 'Worldshaper', 'Author of Reality'], path: ['Fate Reader', 'Worldshaper', 'Author of Reality'],
      subs: ['Constellation Mage:draws power from star charts', 'Void Walker:steps outside the world', 'Chronicler:edits what happened', 'Dreamer:what they imagine, is'] },
  };
  Object.values(KIT).forEach((k) => { k.tags = words(k.tags); k.subs = k.subs.map((s) => { const [name, desc] = s.split(':'); return { id: slug(name), name, desc }; }); });
  // named classes whose advancement differs from their kit's default
  const CLASS_PATHS = { Necromancer: ['High Necromancer', 'Lich King', 'Shadow Monarch'], Mage: ['Archmage', 'Grand Magister', 'Mage Emperor'], Knight: ['Knight Commander', 'Paladin Lord', 'Knight of the Round Sky'],
    Villager: ['Village Head', 'Folk Hero', 'Founder of a Nation'], Assassin: ['Shadowblade', 'Phantom', 'God of Death'], Healer: ['High Healer', 'Saint', 'Sage of Life'], Thief: ['Master Thief', 'Phantom Thief', 'King of Thieves'],
    Berserker: ['Ravager', 'War God', 'Avatar of Wrath'], Paladin: ['Templar', 'Holy Champion', 'Living Saint'], Summoner: ['High Summoner', 'Contract King', 'Gatekeeper of Worlds'], Swordsman: ['Swordmaster', 'Sword Saint', 'Sword God'] };

  // ---------- what a race category means in 2.0 ----------
  // tags, default evolution ({r} = race name), backdrop silhouette, power source override, lifespan, typical weakness
  const CAT = {
    Mortal: { tags: 'willpower growth', evo: ['Awakened {r}', 'Transcendent {r}', 'Divine {r}'], scene: 'kingdom', life: '60–120 years', weak: 'Fragile next to the older races' },
    Giantkin: { tags: 'strength durability', evo: ['Greater {r}', 'Mountain {r}', '{r} Titan'], scene: 'peaks', life: '300–600 years', weak: 'A very large target' },
    Beastkin: { tags: 'beast sense speed', evo: ['Feral {r}', 'Great {r}', '{r} Beast Lord'], scene: 'forest', life: '50–150 years', weak: 'Instinct overrules judgement' },
    Dragon: { tags: 'dragon fire flight', evo: ['Elder {r}', 'Ancient {r}', '{r} Sovereign'], scene: 'volcano', source: 'Dragon Vein', life: 'Thousands of years', weak: 'Pride, and a single reversed scale' },
    Celestial: { tags: 'divine light flight', evo: ['Exalted {r}', 'Arch-{r}', '{r} of the Highest Sphere'], scene: 'heaven', source: 'Divine Grace', life: 'Ageless', weak: 'Bound by the laws of heaven' },
    Fiend: { tags: 'demon dark fire', evo: ['Greater {r}', 'Arch-{r}', '{r} Lord of the Pit'], scene: 'hell', source: 'Hellfire Essence', life: 'Ageless', weak: 'Holy ground and true names' },
    Undead: { tags: 'undead death immortal', evo: ['Greater {r}', 'Elder {r}', '{r} Sovereign of the Grave'], scene: 'grave', source: 'Death Essence', life: 'Already ended', weak: 'Holy light, fire and sunlight' },
    Beast: { tags: 'beast strength sense', evo: ['Dire {r}', 'Mythic {r}', '{r} of Legend'], scene: 'forest', source: 'Primal Essence', life: 'Varies wildly', weak: 'Cannot use tools made for hands' },
    Aquatic: { tags: 'water speed', evo: ['Deep {r}', 'Abyssal {r}', '{r} of the Drowned Throne'], scene: 'ocean', life: '100–400 years', weak: 'Dries out far from water' },
    Construct: { tags: 'tech durability puppet', evo: ['Refined {r}', 'Awakened {r}', '{r} Prime'], scene: 'city', source: 'Core Reactor', life: 'Until the core fails', weak: 'Cannot heal naturally' },
    Elemental: { tags: 'magic transform', evo: ['Greater {r}', 'Primal {r}', '{r} Monarch'], scene: 'shrine', source: 'Elemental Core', life: 'As long as the element endures', weak: 'Undone by the opposing element' },
    Fey: { tags: 'illusion nature trickster', evo: ['High {r}', 'Elder {r}', '{r} of the Twilight Court'], scene: 'forest', source: 'Glamour', life: 'Centuries', weak: 'Cold iron and broken promises' },
    Cosmic: { tags: 'void star psychic', evo: ['Greater {r}', 'Outer {r}', '{r} Beyond the Veil'], scene: 'cosmos', source: 'Aether', life: 'Not measured in years', weak: 'Barely anchored to this reality' },
  };
  Object.values(CAT).forEach((c) => (c.tags = words(c.tags)));
  const RACE_PATHS = { Human: ['Awakened Human', 'Transcendent Human', 'Divine Human'], Goblin: ['Hobgoblin', 'Goblin Lord', 'Goblin Emperor'], Slime: ['Greater Slime', 'Slime Sovereign', 'Primordial Ooze'],
    Skeleton: ['Skeleton Knight', 'Death Knight', 'Bone Sovereign'], Vampire: ['Elder Vampire', 'Vampire Lord', 'True Ancestor'], Orc: ['Orc Champion', 'Orc Warlord', 'Orc Disaster'], Elf: ['High Elf', 'Elder Elf', 'Elf of the First Dawn'],
    Kobold: ['Dragonling', 'Lesser Drake', 'True Dragon'], Imp: ['Lesser Demon', 'Greater Demon', 'Demon Lord'], Zombie: ['Ghoul', 'Revenant', 'Deathless King'], Dwarf: ['Runeborn Dwarf', 'Deep King', 'Forgefather'], Kitsune: ['Three-Tailed Kitsune', 'Six-Tailed Kitsune', 'Nine-Tailed Celestial Fox'] };

  // ---------- backdrops: the far silhouette comes from who you are, the sky and weather from your affinity ----------
  // id | name | silhouette drawn
  const SCENES = rows(`
kingdom|Kingdom|castle
peaks|Mountain Range|mountains
forest|Ancient Forest|trees
volcano|Volcanic Range|volcano
heaven|Celestial Sanctum|columns
hell|Hellscape|spires
grave|Ruined Kingdom|graves
ocean|Open Sea|waves
city|Clockwork City|towers
shrine|Elemental Shrine|torii
cosmos|Outer Sky|rings
ruins|Ancient Ruins|ruins
battlefield|Battlefield|banners
library|Arcane Sanctum|shelves
village|Quiet Village|village
arena|Grand Arena|arena
`).map(([id, name, shape]) => ({ id, name, shape }));
  const KIT_SCENE = { arcane: 'library', mind: 'library', rule: 'kingdom', guard: 'kingdom', heavy: 'arena', martial: 'shrine', dark: 'grave', holy: 'heaven', nature: 'forest', beast: 'forest', bow: 'forest',
    farm: 'village', kitchen: 'village', trade: 'city', craft: 'city', gun: 'city', cosmic: 'cosmos', blade: 'battlefield', polearm: 'battlefield', stealth: 'ruins', rogue: 'ruins', song: 'kingdom', medic: 'village' };

  // ---------- combat roles, power sources, guild ranks, rarity, threat ----------
  const ROLES = { striker: 'Ends fights with direct damage.', tank: 'Takes the hits others cannot.', skirmisher: 'Mobile; strikes and repositions.', assassin: 'One target, removed quickly.', caster: 'Fights with magic at range.',
    controller: 'Shapes the battlefield and locks enemies down.', support: 'Heals and strengthens allies.', summoner: 'Fights through creatures and constructs.', commander: 'Makes everyone nearby better.', wildcard: 'Nobody knows what will happen, including them.' };
  const STAT_ROLE = { STR: 'striker', VIT: 'tank', AGI: 'skirmisher', INT: 'commander', MAG: 'caster', HEA: 'support', CHA: 'commander', LUK: 'wildcard' };
  const STAT_TWIST = { STR: 'Iron-Fisted', VIT: 'Unbreakable', AGI: 'Lightning-Quick', INT: 'Calculating', MAG: 'Spell-Soaked', HEA: 'Mending', CHA: 'Beloved', LUK: 'Fortune-Drunk' };
  const SOURCES = { Mana: 'Ambient magical energy, gathered and shaped by study.', Aura: 'Life force forged into a weapon by training.', Ki: 'Breath and body in perfect agreement.', 'Divine Grace': 'Power lent by a god, and revocable.',
    'Cursed Energy': 'Power distilled from grudges, fear and the dead.', 'Shadow Energy': 'Darkness that obeys.', 'Fighting Spirit': 'Rage and pride, burned as fuel.', Focus: 'Stillness sharpened to a point.', 'Killing Intent': 'Murderous will, tightly leashed.',
    Wits: 'No power at all, really. Just nerve and timing.', 'Spirit Pact': 'Borrowed strength from spirits of the land.', 'Alchemic Tech': 'Reagents, gears and applied cleverness.', 'Life Force': 'Their own vitality, spent carefully.', Insight: 'Knowledge used as a lever.',
    Resonance: 'The world vibrates, and they know the note.', Fortune: 'Luck, treated as a resource.', 'Sovereign Will': 'The authority of one born or made to rule.', 'Primal Bond': 'Shared strength between tamer and beast.', Stubbornness: 'A refusal to lose that defies explanation.',
    Aether: 'The substance between the stars.', 'Dragon Vein': 'Molten power running under the skin.', 'Hellfire Essence': 'The furnace of the pit, carried within.', 'Death Essence': 'The cold that animates what should lie still.', 'Primal Essence': 'The raw vitality of the wild.',
    'Core Reactor': 'An engineered heart that never tires.', 'Elemental Core': 'A knot of pure element where a heart would be.', Glamour: 'The old magic of bargains and seeming.' };
  const GUILD = [
    ['F', 'Unranked', 'Errands, herb gathering and missing cats.'], ['E', 'Novice', 'Trusted with a sword and a simple job.'], ['D', 'Journeyman', 'Handles ordinary monsters without supervision.'],
    ['C', 'Veteran', 'The backbone of every guild hall.'], ['B', 'Elite', 'Sent when a town is in danger.'], ['A', 'Champion', 'Known by name across a kingdom.'],
    ['S', 'Hero-Class', 'One of a handful; summoned by kings.'], ['SS', 'Calamity-Class', 'A strategic asset. Nations negotiate.'], ['SSS', 'Legend', 'The guild does not rank this. It records it.'],
  ].map(([key, name, desc]) => ({ key, name, desc }));
  const RARITY8 = [['Common', '#aab0bd'], ['Uncommon', '#5fe38a'], ['Rare', '#4fa8ff'], ['Epic', '#b97bff'], ['Legendary', '#ffb52e'], ['Mythic', '#ff4d6d'], ['Divine', '#fff1b0'], ['Transcendent', '#7af0ff']]
    .map(([name, color], i) => ({ key: name.toLowerCase(), name, color, stars: i + 1, min: [0, 7, 9, 11, 13, 16, 19, 22][i] }));
  const THREATS = [['Harmless', 0, 'No danger to a village.'], ['Nuisance', 135, 'A patrol can handle it.'], ['Hazard', 235, 'Requires a trained party.'], ['Menace', 440, 'A town-level emergency.'],
    ['Calamity', 950, 'A kingdom mobilises.'], ['World-Ender', 3000, 'There is no plan for this.']].map(([name, min, desc]) => ({ name, min, desc }));
  const STYLES = rows(`
Relentless Pressure|never lets the opponent breathe
Patient Counter|waits for the mistake, then punishes it
Hit and Run|strikes from angles and is gone
Overwhelming Force|ends it in the first exchange
War of Attrition|outlasts everything
Battlefield Control|decides where the fight happens
Dirty Tricks|sand, feints and no shame
Textbook Form|flawless fundamentals
Wild Instinct|no plan, only reflex
Glass Cannon|all offence, nothing held back
Guardian Stance|fights to protect, not to win
Showmanship|the crowd is part of the technique
Cold Calculation|every move was decided an hour ago
Borrowed Power|lets summons and tools do the work
Lucky Fool|stumbles to victory, somehow
One Decisive Blow|everything staked on a single strike
`).map(([name, desc]) => ({ id: slug(name), name, desc }));

  // ---------- artifacts, armour, blessings, curses ----------
  // name | type | weight | % bonuses | % drawback | kits it favours (blank = any) | appearance | lore | drawback in words
  const ARTIFACTS = rows(`
Lifedrinker|Sword|6|STR 25 AGI 10|VIT -12|blade heavy rule|a black blade with a faint red pulse|Forged for a king who wished to win every war.|It takes a year of the wielder's life for every life it ends.
Grimoire of Lost Names|Tome|6|MAG 25 INT 15|CHA -10|arcane dark mind cosmic|a chained book that turns its own pages|It learns by eating memories, including its reader's.|The owner forgets one cherished thing for every great spell.
Aegis of the Last Stand|Shield|6|VIT 30|STR -10|guard holy rule|a battered shield that glows when others are in danger|Carried by the only survivor of a doomed rearguard.|It shelters allies by drawing their wounds onto the bearer.
Gambler's Ring|Ring|8|LUK 40|INT -8|trade rogue|a plain ring with a die in place of a gem|Won from a devil in a game that is technically still going.|Every stroke of luck is a loan, repaid at the worst moment.
Crown of the Hollow King|Crown|4|CHA 30 INT 10|HEA -15|rule dark|a tarnished crown that is always cold|The king who wore it rules a kingdom nobody remembers.|Subjects obey; none of them can love the wearer.
Boots of the Seventh Wind|Boots|10|AGI 28||rogue stealth bow polearm|soft boots that never leave prints|Stolen from the wind itself, which still wants them back.|Standing still becomes almost unbearable.
Heartwood Staff|Staff|10|HEA 22 MAG 12||nature medic holy|a living branch that flowers in winter|Cut, with permission, from the oldest tree in the world.|It withers if its bearer kills in anger.
Gauntlets of the Fallen Star|Gauntlets|6|STR 30|AGI -8|martial heavy|fists of pitted meteoric iron|Hammered from a star that fell on a battlefield.|They grow heavier with every defeated foe.
Mask of a Thousand Faces|Mask|6|CHA 15 AGI 15||stealth rogue song|a blank white mask|Each wearer leaves a face behind inside it.|Wear it too long and the original face is forgotten.
Dragonbone Bow|Bow|6|AGI 18 STR 14||bow|a recurve of pale bone strung with sinew|The dragon it was carved from is not entirely gone.|It refuses to loose at dragons.
Clockwork Heart|Relic|5|VIT 20 INT 15|HEA -15|craft gun|a ticking brass mechanism under the ribs|A replacement for a heart that stopped.|It must be wound every dawn, without fail.
Saint's Reliquary|Relic|5|HEA 30 CHA 10||holy medic|a small silver casket of warm light|Holds a finger-bone of the first healer.|It goes dark for anyone who refuses a plea for help.
Sunforged Lance|Spear|5|STR 20 MAG 15||polearm holy|a golden spear too bright to look at directly|Quenched in the first sunrise after a hundred-year night.|It is nothing but an ordinary spear after dusk.
Whispering Dagger|Dagger|8|AGI 20 LUK 10|CHA -8|stealth rogue dark|a thin blade that murmurs when unsheathed|It knows the secrets of everyone it has cut.|It tells its owner's secrets too, in their sleep.
Cauldron of Plenty|Relic|8|HEA 20 CHA 12||kitchen farm trade|a dented iron pot that is never empty|It fed a besieged city for three winters.|Everything cooked in it tastes faintly of turnip.
Banner of the Unbroken|Banner|5|CHA 25 VIT 12||rule guard song|a torn standard that never touches the ground|Rallied a broken army nine times in one day.|If it falls, so does the bearer's courage.
Monocle of Cold Truth|Relic|8|INT 28|CHA -10|mind craft trade|a lens that shows things as they are|Made by a scholar tired of being lied to.|It cannot be taken off around loved ones without regret.
Star Chart of the Drowned Astronomer|Tome|4|MAG 18 LUK 18||cosmic mind arcane|a map of constellations that no longer exist|It charts a sky from before the gods rearranged it.|Navigating by it leads somewhere true, never somewhere safe.
Fang of the Old Wolf|Charm|10|STR 12 AGI 12||beast bow nature|a great yellowed tooth on a cord|Given freely by a wolf spirit, which is rare.|The pack expects its bearer at every full moon.
Reaper's Hourglass|Relic|3|MAG 22 AGI 14|LUK -15|dark cosmic stealth|black sand that sometimes falls upward|It measures other people's remaining time.|Its owner can never learn their own.
Hammer of the First Forge|Hammer|4|STR 18 INT 18||craft heavy|a smith's hammer with a head like a small anvil|Every legendary weapon was struck by it at least once.|It breaks anything made carelessly, including plans.
Lute of the Last Encore|Instrument|8|CHA 26|VIT -6|song|a lute with one string of silver|It was played at the end of an age.|The audience always demands one more song.
Thread of Second Chances|Charm|2.5|LUK 30 HEA 15||any|a single golden thread tied at the wrist|Pulled loose from the loom of fate.|It has exactly one use, and it chooses when.
Eye of the Abyss|Relic|2|MAG 35|HEA -20|dark cosmic arcane|an obsidian orb with a slow-moving pupil|It was found looking up from the bottom of the deepest well.|It looks back, and it is learning.
Kingmaker's Coin|Charm|6|LUK 20 CHA 15||trade rule rogue|a gold coin with a crown on both sides|Flipped to settle the succession of four dynasties.|It lands on its edge when the question truly matters.
Mantle of Falling Snow|Cloak|6|MAG 18 VIT 12||arcane nature|a white cloak that is always cold and never wet|Woven by a snow spirit for a mortal she loved.|Warmth of any kind slowly unravels it.
Chainbreaker|Axe|5|STR 26 VIT 10||heavy farm|a crude axe made from melted shackles|Forged by slaves on the night they stopped being slaves.|It will not strike anyone in chains.
Pilgrim's Sandals|Boots|10|VIT 16 HEA 10||holy farm medic martial|plain straw sandals, endlessly repaired|They have walked every road to every shrine.|Their wearer may never own a home.
Tome of Ten Thousand Recipes|Tome|8|HEA 18 INT 14||kitchen medic craft|a grease-stained book as thick as a brick|Half cookbook, half pharmacopoeia, entirely illegible.|Recipe one thousand and one is poison. Nobody knows which that is.
Blade of the Unwritten|Sword|1.5|STR 30 MAG 30|LUK -20|blade cosmic rule|a sword whose edge is a line of blank white|It cuts things out of the story.|Whatever it destroys is forgotten by everyone but its wielder.
`).map(([name, type, weight, b, d, kits, look, lore, cost]) => ({ id: slug(name), name, type, weight: +weight, bonus: Object.assign(bonus(b), bonus(d)), kits: words(kits), look, lore, cost }));
  const ARMOR = rows(`
Patched Travelling Cloak|light|0
Padded Gambeson|light|0
Boiled Leather Jerkin|light|1
Ranger's Hooded Mantle|light|2
Shadow-Stitched Leathers|light|3
Silk Robes of the Academy|robe|1
Rune-Threaded Vestments|robe|3
Starlit Mantle|robe|5
Chain Hauberk|medium|1
Scale Coat|medium|2
Knight's Half-Plate|heavy|3
Dwarf-Forged Full Plate|heavy|4
Mithril Mail|medium|5
Dragonscale Harness|heavy|6
Blessed Surcoat|medium|3
Bone-Plate of the Barrow|heavy|4
Living Bark Armour|medium|3
Clockwork Exo-Frame|heavy|4
Wind-Woven Gi|light|3
Royal Regalia|robe|4
Abyssal Carapace|heavy|6
Seraph-Feather Raiment|robe|7
Armour of the Unconquered|heavy|8
Raiment of Woven Fate|robe|9
`).map(([name, weight, tier]) => ({ id: slug(name), name, weight, tier: +tier }));
  const KIT_ARMOR = { light: 'stealth rogue bow martial song trade farm kitchen beast', robe: 'arcane dark holy mind cosmic medic nature rule', medium: 'polearm gun craft blade', heavy: 'guard heavy' };
  // name | weight | % bonuses | description
  const BLESSINGS = rows(`
Blessing of the Hearth|30|HEA 10|Food is never scarce where they make camp.
Blessing of the Open Road|30|AGI 10|Roads shorten under their feet.
Blessing of the Forge|24|STR 10|Tools and weapons never fail in their hands.
Blessing of the Owl|24|INT 10|The right page always falls open.
Blessing of the Tide|20|MAG 10|Mana returns with the turning of the sea.
Blessing of the Shield-Mother|20|VIT 12|The first blow of any battle lands softly.
Blessing of the Laughing God|16|LUK 15|Jokes at their expense go badly for the teller.
Blessing of the Dawn|14|CHA 12|People trust them a little too easily.
Blessing of the Harvest Moon|12|HEA 8 LUK 8|What they plant, grows. This includes ideas.
Blessing of the War Saint|8|STR 10 VIT 10|They do not tire while defending another.
Blessing of the Silent Star|6|MAG 12 INT 8|Once a year, a wish is quietly granted.
Blessing of the World Tree|3|HEA 15 VIT 15|Wounds taken for others' sake heal by morning.
Blessing of the Nameless Goddess|1.5|LUK 30|Something powerful is fond of them, and will not say why.
`).map(([name, weight, b, desc]) => ({ id: slug(name), name, weight: +weight, bonus: bonus(b), desc }));
  const CURSES = rows(`
Curse of Spilled Salt|30|LUK -10|Small things go wrong at small moments.
Curse of the Heavy Tongue|24|CHA -10|The right words arrive an hour late.
Curse of Brittle Bones|24|VIT -10|Old injuries never quite heal.
Curse of the Wandering Eye|20|INT -8|They cannot finish a book.
Curse of Cold Hands|20|HEA -12|Their touch soothes nothing.
Curse of the Second Shadow|14|AGI -8|Something follows a step behind, and trips them.
Curse of the Borrowed Hour|10|VIT -8 LUK -8|They are living on time that belongs to someone else.
Curse of the Hungry Blade|10|HEA -10 STR 12|Their weapon must be fed, and it is not picky.
Curse of Echoing Sin|8|CHA -12 MAG 10|An ancestor's crime is written on their face.
Curse of the Witch's Bargain|6|MAG 18 VIT -14|Great power, and a body that is slowly being repossessed.
Curse of Undying|3|VIT 20 HEA -25|They cannot die. They can still be hurt.
Curse of the Forgotten|2|CHA -20 AGI 15|People forget them the moment they look away.
Curse of the Final Chapter|1|LUK -25 STR 15 MAG 15|Fate has already written their ending, in detail.
`).map(([name, weight, b, desc]) => ({ id: slug(name), name, weight: +weight, bonus: bonus(b), desc }));

  // ---------- the world ----------
  // name | kind | description | kits it attracts
  const FACTIONS = rows(`
The Adventurers' Guild|Guild|Contracts, ranks and a notice board that never empties.|any
Order of the Dawn Shield|Knightly Order|Sworn protectors of roads and pilgrims.|guard holy blade polearm
The Grey Ledger|Merchant League|Owns the debts of three kingdoms.|trade rule mind
Circle of the Nine Towers|Mage Academy|Where magic is studied, licensed and argued about.|arcane mind cosmic craft
The Hollow Court|Dark Cabal|Necromancers who consider death a matter of paperwork.|dark stealth
Wardens of the Green|Druid Circle|They speak for the forests, and the forests are angry.|nature beast bow
The Iron Wolves|Mercenary Company|Paid in advance, loyal until dusk.|heavy blade gun polearm
Church of the Seven Lamps|Temple|Healers, confessors and a surprising number of spies.|holy medic song
The Velvet Knives|Assassin Brotherhood|Every contract is honoured. Every one.|stealth rogue
Kingdom of Aldermere|Kingdom|An old, comfortable realm with a young, ambitious queen.|rule guard farm song
The Sunken Throne|Sea Empire|Rules the trade winds and everything under them.|trade gun rogue
Clans of the Red Steppe|Tribal Confederation|A hundred banners that unite only for war.|heavy beast bow martial
Monastery of Still Water|Martial Sect|A thousand steps up, and they make you carry water.|martial medic mind
The Brass Assembly|Artificers' Union|If it ticks, hisses or explodes, they made it.|craft gun
The Wandering Table|Cooks' Fellowship|Travelling chefs who feed armies and settle feuds.|kitchen farm medic
The Unseen College|Secret Society|Officially does not exist; has a newsletter.|mind arcane stealth cosmic
House of Masks|Performers' Troupe|Actors, dancers and the best intelligence network alive.|song rogue trade
The Free Farmsteads|Commonfolk League|No lords, no taxes, a great many pitchforks.|farm kitchen beast
Legion of the Black Sun|Demon Host|It marches for a throne that has been empty for an age.|dark heavy rule
Choir of the Highest Sphere|Celestial Host|Heaven's bureaucracy, with swords.|holy guard cosmic
The Deepwatch|Frontier Wardens|They hold the last wall against what lives below.|guard bow heavy craft
Nobody's Men|Outlaw Band|Thieves with a code, on good days.|rogue stealth gun bow
`).map(([name, kind, desc, kits]) => ({ id: slug(name), name, kind, desc, kits: words(kits) }));
  const PROFESSIONS = rows(`
Herbalist|gathers and sells remedies
Blacksmith's Striker|swings the big hammer
Cartographer|draws the edges of the known world
Innkeeper|runs a common room and knows every rumour
Fisher|patient, weathered, unbothered
Scribe|copies contracts and love letters alike
Tanner|smells terrible, eats well
Brewer|makes friends professionally
Jeweller|turns loot into money
Stable Hand|trusted by horses, which says a lot
Gravedigger|quiet work with quiet clients
Street Cook|feeds a district from one cart
Tailor|knows everyone's measurements and secrets
Bounty Clerk|stamps the paperwork on dead monsters
Ferryman|crosses the same river forty times a day
Beekeeper|calm under pressure
Bookbinder|repairs what others burn
Lamplighter|walks the city at dusk
Midwife|has seen every kind of beginning
Mushroom Farmer|works in the dark, happily
Toymaker|carves small joys
Rat-Catcher|unglamorous and never unemployed
Glassblower|shapes fire with breath
Debt Collector|polite, at first
`).map(([name, desc]) => ({ id: slug(name), name, desc }));
  // monster classification used by the Codex and the threat rating
  const MONSTER_CLASSES = rows(`
Vermin|Rats, slimes and things that bite ankles.|F–E
Pack Hunter|Dangerous in numbers: wolves, goblins, kobolds.|E–D
Lone Predator|One creature that needs a full party: ogres, wyverns.|C–B
Dungeon Lord|The master of a lair, with minions and a grudge.|B–A
Calamity Beast|A walking natural disaster.|S
Named Horror|It has a name, a history and a body count.|S–SS
Demon Lord|Commands armies and is fought by heroes.|SS–SSS
World Eater|Recorded only in the past tense.|Beyond rank
`).map(([name, desc, rank]) => ({ id: slug(name), name, desc, rank }));

  // ---------- personality ----------
  const TRAITS = words('Stoic Cheerful Brooding Reckless Meticulous Sardonic Gentle Proud Curious Lazy Fierce Shy Blunt Dramatic Patient Greedy Loyal Suspicious Dreamy Stubborn Polite Mischievous Honourable Ruthless Warm Aloof Hot-headed Calm Vain Earnest Cynical Fearless Anxious Generous Cunning Melancholy Boisterous Devout Irreverent Tender');
  const MOTIVES = ['to repay a debt that money cannot cover', 'to find the one who left without a word', 'to be remembered by someone, anyone', 'to protect a small place the world has never heard of', 'to see what is past the edge of the map',
    'to prove a dead mentor right', 'to prove a living parent wrong', 'to atone for a choice made in fear', 'to become strong enough never to kneel again', 'to earn a quiet life and a house with a garden', 'to break a prophecy that names them',
    'to fulfil a prophecy that names them', 'to taste every dish in the world', 'to win back a name that was taken', 'to bury a friend where they asked to be buried', 'to find out what they actually are', 'to make a tyrant afraid',
    'to keep a promise made to a child', 'to master their art so completely that it bores them', 'to outlive everyone who laughed'];
  const FLAWS = ['cannot refuse a challenge', 'trusts far too easily', 'trusts no one at all', 'freezes when children are in danger', 'collects grudges like coins', 'never asks for help', 'gambles when nervous', 'talks to enemies when they should strike',
    'is terrified of deep water', 'cannot lie convincingly', 'lies even when the truth would do', 'holds back against anyone weaker', 'holds nothing back against anyone', 'falls asleep at the worst times', 'is hopelessly lost without a guide',
    'needs to be liked', 'will not retreat', 'forgets to eat for days', 'is superstitious to the point of paralysis', 'keeps every promise, even the foolish ones'];
  const INCIDENTS = ['held a bridge alone until dawn', 'talked a dragon out of a village', 'won a duel without drawing a weapon', 'survived a dungeon collapse that buried a whole expedition', 'cured a town and refused payment',
    'lost a tournament final on purpose', 'burned a contract in front of the noble who signed it', 'walked out of the cursed forest three days after being declared dead', 'cooked a meal that ended a blood feud',
    'stole a crown and returned it the next morning, polished', 'was banned from an entire city for reasons nobody will discuss', 'saved a caravan by getting spectacularly lost', 'stood between a mob and a stranger',
    'broke a siege with a rumour', 'tamed the beast the kingdom had sent an army to kill', 'slept through an assassination attempt', 'carried a wounded rival forty miles to a healer', 'rang the bell that warned the city'];
  const OBJECTIVES = ['Reach the capital before the first snow.', 'Find the second half of a broken map.', 'Earn the next guild rank honestly.', 'Track down the maker of their weapon.', 'Deliver a letter to someone who may be dead.',
    'Enter the grand tournament under a false name.', 'Climb the tower nobody returns from.', 'Pay off the last of the debt.', 'Find a teacher worth the name.', 'Lift a curse, their own or another\'s.', 'Assemble a party that will not betray them.',
    'Stand before the demon lord and ask one question.', 'Get home.', 'Recover what was stolen from their family.', 'Decide which side they are on.'];

  // ---------- earned titles and fate ratings: tested in order against the finished character ----------
  // x = { c (character), p (picks), top, low, rarity (0–7), potential (1–100), tags (Set) }
  const TITLES = [
    ['One-Hit Wonder', (x) => x.c.stats.STR >= 100 && x.c.stats.VIT < 25], ['The Unkillable', (x) => x.c.stats.VIT >= 100], ['Faster Than Rumour', (x) => x.c.stats.AGI >= 100], ['Walking Library', (x) => x.c.stats.INT >= 100],
    ['Storm in a Robe', (x) => x.c.stats.MAG >= 100], ['The One Who Mends', (x) => x.c.stats.HEA >= 80], ['Voice of the People', (x) => x.c.stats.CHA >= 80], ['Fortune\'s Favourite', (x) => x.c.stats.LUK >= 80],
    ['Jack of All Trades', (x) => Math.min(...Object.values(x.c.stats)) >= 22], ['Glass Cannon', (x) => (x.c.stats.STR >= 60 || x.c.stats.MAG >= 60) && x.c.stats.VIT <= 10], ['Gentle Monster', (x) => x.tags.has('demon') && x.p.alignment.moral >= 2],
    ['Oathbreaker', (x) => x.p.cls.kit === 'guard' && x.p.alignment.moral <= -2], ['Pacifist', (x) => x.c.stats.STR <= 6 && x.c.stats.MAG <= 6], ['Late Bloomer', (x) => x.potential >= 85 && x.c.rankIndex <= 2],
    ['Burned Out Prodigy', (x) => x.potential <= 20 && x.c.rankIndex >= 4], ['Dragon\'s Bane', (x) => /Dragon Slayer/.test(x.p.cls.name)], ['Grave Dodger', (x) => x.tags.has('regen') && x.tags.has('luck')],
    ['Self-Taught', (x) => /Orphan|Slums|Raised by Wolves|Hermit/.test(x.p.origin.name)], ['Blue Blood', (x) => /Royal|Noble|Empire|Court/.test(x.p.origin.name)], ['Cursed and Blessed', (x) => !!(x.c.blessing && x.c.curse)],
    ['Relic Bearer', (x) => !!x.c.artifact], ['Twice-Marked', (x) => x.c.affinities.length > 1], ['Thread-Tangled', (x) => x.c.threads.length >= 2], ['Hometown Hero', (x) => x.p.cls.kit === 'farm' && x.c.rankIndex >= 3],
    ['The Reluctant', (x) => x.c.rankIndex >= 5 && x.p.alignment.moral === 0], ['Scourge of Nations', (x) => x.c.rankIndex >= 7 && x.p.alignment.moral <= -2], ['Hope of the Age', (x) => x.c.rankIndex >= 6 && x.p.alignment.moral >= 2],
    ['Underestimated', (x) => x.rarity <= 1 && x.c.rankIndex >= 4], ['One in a Million', (x) => x.rarity >= 6], ['Unremarkable', (x) => x.rarity === 0 && x.c.rankIndex <= 1],
  ].map(([name, test]) => ({ id: slug(name), name, test }));
  const FATES = [
    ['Forgotten God', 'A divinity that lost its worshippers and, with them, its name.', (x) => x.rarity >= 6 && x.c.rankIndex <= 3], ['Walking Catastrophe', 'Wherever they go, history gets written quickly.', (x) => x.c.rankIndex >= 7 && x.p.alignment.moral <= -1],
    ['Blessed by Destiny', 'The wheel leans their way, and always has.', (x) => x.c.stats.LUK >= 60 && !x.c.curse], ['Cursed Existence', 'Fate holds a grudge, and it is personal.', (x) => !!x.c.curse && !x.c.blessing && x.c.stats.LUK <= 9],
    ['Unmeasurable Potential', 'The appraisal crystal cracked.', (x) => x.potential >= 99], ['Anomaly of Fate', 'This combination should not exist. The loom has no pattern for it.', (x) => x.c.threads.length >= 2 || x.rarity >= 5],
    ['Unlikely Survivor', 'Weak, unlucky, outmatched, and still here.', (x) => x.c.rankIndex <= 1 && x.c.stats.LUK >= 25], ['Sleeping Dragon', 'Ordinary today. Do not be nearby on the day that changes.', (x) => x.potential >= 80 && x.c.rankIndex <= 2],
    ['Peak Already Passed', 'They are everything they will ever be. It is still a great deal.', (x) => x.potential <= 15 && x.c.rankIndex >= 4], ['Chosen Burden', 'Great power, handed to someone who never asked.', (x) => x.c.rankIndex >= 5 && x.p.cls.kit === 'farm'],
    ['Twin-Threaded', 'Two destinies are tied to one soul; only one can finish.', (x) => x.c.affinities.length > 1 && !!x.c.blessing && !!x.c.curse], ['Star of Calamity', 'Born under a sign the astrologers refuse to draw.', (x) => x.p.alignment.moral <= -2 && x.potential >= 70],
    ['Lantern in the Dark', 'Not the strongest. The one the others follow anyway.', (x) => x.p.alignment.moral >= 2 && x.c.stats.CHA >= 30], ['Fortune\'s Fool', 'Luck carries them further than skill ever could.', (x) => x.c.topStat === 'LUK'],
    ['Steady Thread', 'A plain, strong strand in the weave. Most of the world rests on these.', () => true],
  ].map(([name, desc, test]) => ({ id: slug(name), name, desc, test }));
  // hidden traits: revealed on request. name | description | what unlocks it | weight
  const HIDDEN = rows(`
Dormant Bloodline|An older, stronger lineage sleeps under the obvious one.|Awakens at the edge of death.|20
Sealed Memory|They have forgotten a life lived before this one.|Returns when they hear a certain name.|16
Unpaid Debt to a Spirit|A childhood bargain, long forgotten by one of the parties.|Comes due at the next crossroads.|16
Second Soul|There is a quiet passenger behind their eyes.|Speaks when the first soul gives up.|10
Latent Affinity|A second element they have never once touched.|Surfaces under extreme emotion.|22
Heir to Nothing|Legal claimant to a kingdom that no longer exists.|Matters when the ruins are found.|14
Marked by a Dragon|A dragon chose them at birth, for reasons of its own.|The mark burns when the dragon is near.|8
Favourite of Death|Death has let them go, more than once.|The favour will be called in.|8
Counterfeit Fate|Their destiny was swapped with another's.|Revealed when the two meet.|6
Seed of a Demon Lord|A throne in the pit is waiting for them to grow up.|Awakens at rank S.|3
Fragment of a Hero|A dead hero's will is lodged in their soul.|Answers a cry for help.|6
Witness Protection|Something powerful hid them here, and changed their face.|Unravels if they return home.|8
Perfectly Ordinary|There is no secret. This is, itself, astonishing.|Nothing to unlock.|24
`).map(([name, desc, unlock, weight]) => ({ id: slug(name), name, desc, unlock, weight: +weight }));
  // transformation forms a character may be able to reach
  const TRANSFORMS = rows(`
Berserker State|heavy martial|strength|Reason is traded for raw power.
Dragon Aspect|any|dragon|Scales, claws and a furnace in the chest.
Shadow Form|dark stealth|shadow|The body becomes living darkness.
Avatar of Light|holy|divine|A brief vessel for heaven's attention.
Beast Shape|nature beast|beast|Four legs, sharp teeth, clear purpose.
Overdrive|craft gun|tech|Every limiter removed. The warranty is void.
Elemental Body|arcane|magic|Flesh gives way to pure affinity.
Demon Release|any|demon|The seal slips, deliberately.
Lich Ascension|dark|undead|The last step away from mortality.
Limit Release|any|willpower|No form at all; simply more.
Starlit Mantle|cosmic|star|The night sky, worn like a coat.
Blood Awakening|any|blood|The bloodline answers at last.
Chrono-Stasis Form|arcane cosmic mind|time|Stepping half a second outside the river of time.
Singularity Core|cosmic arcane|gravity|Weight bends inward until nothing near them falls straight.
Resonant Choir|song|sound|Their voice splits into harmonics that shatter steel and resolve.
Philosopher's Vessel|craft medic|alchemy|Blood and mercury trade places; every wound transmutes.
Thread-Master's Frame|rogue stealth mind|puppet|Joints lock to unseen wires, moving faster than muscle allows.
Kaleidoscope Mirage|stealth mind song|illusion|Three versions of them stand in the same breath; only one bleeds.
Prism Carapace|guard heavy craft|crystal|Refracting facets grow over the skin, turning spells into rainbows.
Unsealed Meridian|martial holy|seal|Seven inner locks snap open at once, flooding the body with stored years.
Plaguebloom Mantle|dark nature medic|poison|Every exhale carries spores that only spare the host.
Null-Horizon|dark cosmic|void|Edges blur into erasure; attacks vanish an inch before landing.
Fool's Gambit|rogue trade|luck|Probability tilts absurdly in their favour for sixty heartbeats.
Solstice Halo|holy rule|sun|A second dawn ignites behind their shoulders, burning away shadow.
`).map(([name, kits, tag, desc]) => ({ id: slug(name), name, kits: words(kits), tag, desc }));

  root.WOF_CODEX = { slug, AFFINITIES, HYBRIDS, ABILITIES, BLOODLINES, KIT, CLASS_PATHS, CAT, RACE_PATHS, SCENES, KIT_SCENE, ROLES, STAT_ROLE, STAT_TWIST, SOURCES, GUILD, RARITY8, THREATS, STYLES,
    ARTIFACTS, ARMOR, KIT_ARMOR, BLESSINGS, CURSES, FACTIONS, PROFESSIONS, MONSTER_CLASSES, TRAITS, MOTIVES, FLAWS, INCIDENTS, OBJECTIVES, TITLES, FATES, HIDDEN, TRANSFORMS };
})(typeof window !== 'undefined' ? window : globalThis);
