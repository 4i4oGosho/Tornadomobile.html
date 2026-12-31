/* ==================== 21 co-pilot, awards, results, garage rules, album ==================== */
/* DORIS: Doppler Observation and Route Information System. cd: seconds before the same remark may return */
const LINES = {
  start: { cd: 0, L: ['The storm is straight ahead. Try to stay on the road. It is what the road is for.', 'Good evening. The forecast calls for poor decisions.', 'Radar is up, tires are round, insurance is theoretical.', 'Storm ahead. I took the liberty of notifying your next of kin.', 'Seat belt, camera, courage. Two out of three will do.'] },
  startN: { cd: 0, L: ['It is dark, so wait for lightning before you shoot. Or for the tornado to introduce itself.', 'Night chase. The tornado is the part of the dark that is louder.'] },
  startW: { cd: 0, L: ['This one hides in the rain. Find an angle, or a towel.'] },
  wall: { cd: 90, L: ['The wall cloud is rotating. That is meteorology for “uh-oh.”', 'See the cloud getting lower? It is not tired.', 'Rotation is tightening. Get into position.'] },
  form: { cd: 90, L: ['Funnel coming down. Camera ready.', 'And there it is. Punctual, for once.', 'We have a funnel. Please look surprised.'] },
  touch: { cd: 90, L: ['Touchdown. The tornado has landed.', 'It is on the ground. So are we, for now.', 'Contact with the ground confirmed. Its, not ours.'] },
  ef3: { cd: 200, L: ['Now EF3. That is the car-throwing kind. We are in a car.', 'EF3 and growing. So is my concern.'] },
  ef5: { cd: 200, L: ['EF5. Statistically, this is where sensible people leave.', 'That is an EF5. There is no EF6. I checked.'] },
  rope: { cd: 90, L: ['It is roping out. Last chance for a portrait.', 'The tornado is losing its figure. Final frames, please.'] },
  gone: { cd: 60, L: ['And it is gone. Let us also be gone.', 'Show over. Nobody clapped, but I felt it.'] },
  near: { cd: 45, L: ['You are very close. I say this with love.', 'That is not wind noise. That is the tornado.', 'The scenery is now moving sideways. We should not join it.'] },
  far: { cd: 60, L: ['The storm is getting away. The gas pedal is on the right.', 'We appear to be chasing nothing. It is a peaceful hobby.'] },
  lift: { cd: 5, L: ['We are airborne. Technically, this is flying.', 'No panic. Actually, a little panic.', 'Please return your seat to the upright position. Any upright position.'] },
  land: { cd: 5, L: ['A landing. Five out of ten.', 'We have arrived. The local time is luck.', 'Any landing you can drive away from goes on the invoice.'] },
  hail: { cd: 50, L: ['Hail. Golf-ball size. Somewhere, a golfer is confused.', 'The roof is taking this personally.', 'Free ice. The delivery could be gentler.'] },
  bolt: { cd: 30, L: ['Lightning, very near. The tires do not help, incidentally.', 'That one had our address on it.'] },
  zap: { cd: 5, L: ['We have been struck by lightning. The radio now gets every station.', 'Direct hit. My clock says 1985.'] },
  low: { cd: 45, L: ['The truck would like a word. Several, in fact.', 'Smoke is coming out of the engine. It belongs inside.'] },
  film3: { cd: 5, L: ['Three frames left. Make them count, or at least make them sharp.'] },
  out: { cd: 2, L: ['That was the last frame. We can go home now. Please.', 'Camera empty. Dignity, optional. Drive.'] },
  empty: { cd: 6, L: ['No frames left. You could try remembering it.'] },
  repeat: { cd: 12, L: ['We have that one already.', 'Same photo, lower price. Move, zoom, or wait for lightning.'] },
  cow: { cd: 40, L: ['That was a cow. Was.', 'Cow, two o’clock. Rising.', 'A cow has left the farm. It did not use the gate.'] },
  cowhit: { cd: 20, L: ['The cow is fine. It is also disappointed.', 'She was standing there first.'] },
  car: { cd: 40, L: ['A sedan has joined the tornado. Unoccupied. Let us say unoccupied.', 'That car is now a convertible.'] },
  bump: { cd: 20, L: ['We should exchange insurance details. We will not.', 'Somebody was honking. Now we know why.'] },
  warn: { cd: 14, L: ['Farm warned. They are heading for the cellar.', 'Family warned. The dog was already in the cellar.', 'They waved. With all five fingers, for once.'] },
  saved: { cd: 5, L: ['The house is gone. The family is fine, because you honked.', 'House lost, family found. Good work.'] },
  house: { cd: 40, L: ['That house now has an open floor plan. The family was at bingo.', 'Nobody was home. The home is no longer home either.'] },
  pole: { cd: 60, L: ['The power is out. Candles, everyone.', 'Power line down. The county is now very romantic.'] },
  probe: { cd: 4, L: ['Probe away. Now it only needs a tornado.', 'Probe on the ground. Kindly do not park next to it.'] },
  probeok: { cd: 4, L: ['The probe is inside. Data coming in. Science says thank you.', 'Direct hit. The probe is having a terrible, useful day.'] },
  probemiss: { cd: 20, L: ['The tornado has declined our probe. Try the next one straight ahead of it.'] },
  water: { cd: 25, L: ['This is a truck, not a boat. The brochure was clear.', 'The road is behind us. The fish are in front.'] },
  field: { cd: 150, L: ['You have left the road. The road misses you.', 'Off-road. The wheat did nothing to you.'] },
  fence: { cd: 60, L: ['That was a fence. In the past tense.'] }, mailbox: { cd: 40, L: ['That was somebody’s mailbox. And somebody’s mail.'] }, cactus: { cd: 40, L: ['Cactus: one. Truck: also one, but it hurts more.'] },
  crash: { cd: 25, L: ['That was solid. We were not.', 'I had marked that on the map as “avoid.”'] },
  anchor: { cd: 20, L: ['Anchors down. We are now furniture.', 'Anchored. It can come to us.'] }, anchorno: { cd: 6, L: ['Stop first. Anchors at speed are called an accident.'] },
  job: { cd: 60, L: ['All three contracts done. Overachieving suits you.'] },
  /* on foot */
  outside: { cd: 40, L: ['You are leaving the vehicle. I would like that noted in the log.', 'Fresh air. About ninety miles an hour of it.', 'I will wait here. I am bolted to the dashboard.'] },
  wrecked: { cd: 5, L: ['The truck has stopped being a truck. I am fine, thank you for asking.', 'That was our ride. Past tense.'] },
  lowfoot: { cd: 25, L: ['You have had better days. Get down, or get inside.', 'You are held together by adrenaline. Find cover.'] },
  runover: { cd: 10, L: ['That was a car. They have lights. Big ones.', 'Look left, look right, look at the tornado, look left again.'] },
  knocked: { cd: 14, L: ['Wind: one. You: zero. Stay down.', 'Stay down. The ground is the one thing here that is not moving.'] },
  nearfoot: { cd: 30, L: ['You are on foot next to a tornado. I have run out of polite ways to say this.', 'I can see you and the tornado in the same window. I do not like the picture.'] },
  taken: { cd: 5, L: ['You are flying. Without me. I am trying not to be jealous.', 'Come back! You have the keys!'] },
  cellar: { cd: 12, L: ['Good. Door shut, head down.', 'A cellar. At last, a place with common sense.'] },
  hid: { cd: 5, L: ['It went right over you. Five stars for the cellar.', 'It has passed. You may come up and look at what used to be here.'] },
  helped: { cd: 5, L: ['Fixed with a wrench and confidence. Mostly the wrench.', 'One driver rescued. They will tell this story wrong for years.'] },
  pet: { cd: 8, L: ['The cow approves. This is the most successful part of the day.', 'Very professional.'] },
  survey: { cd: 12, L: ['Noted: the house was over there. And there. And there.', 'Damage logged. Wood, nails and a surprising number of spoons.'] },
  gnome: { cd: 5, L: ['A garden gnome. He has seen things.', 'Another gnome for the yard. They are starting to look at me.'] },
  fixed: { cd: 5, L: ['Running again. Do not ask how many screws were left over.', 'Good as used.'] },
  freed: { cd: 5, L: ['They are out. The dog insisted on going first.', 'Family freed. They asked about the house. I changed the subject.'] },
  zapfoot: { cd: 5, L: ['Struck by lightning, on foot. Your hair has never had such volume.'] },
  hailfoot: { cd: 40, L: ['It is raining ice, and you are outside. An interesting choice.', 'The truck has a roof, by the way. I mention it only now.'] },
  ride: { cd: 5, L: ['Our truck is leaving without us.', 'That was our truck. It is the sky’s truck now.'] },
  /* gear */
  rocket: { cd: 8, L: ['Rocket away. On the invoice it is a weather instrument.', 'Launch. Somewhere a neighbor is very confused.'] },
  rockethit: { cd: 4, L: ['Rocket inside the funnel. Data is pouring in.', 'Direct hit. The tornado did not notice. Science did.'] },
  rocketmiss: { cd: 4, L: ['Missed. It is only the size of a town, after all.', 'The rocket went to see the rest of the county.'] },
  balloon: { cd: 8, L: ['Balloon away. It knows more about the sky than we do.', 'Balloon up. Now we know where it is going. The storm, not us.'] },
  tripod: { cd: 8, L: ['The tripod is braver than you. It is also insured for less.', 'Camera set. Step away slowly, as you would from a bear.'] },
  tripodgone: { cd: 5, L: ['The tripod has gone to find a better angle.', 'We lost the tripod. The photos are already here.'] },
  mast: { cd: 8, L: ['The mast is up. We are now paid for wind. Finally.'] }, mastgone: { cd: 5, L: ['The wind mast has measured its last wind.'] },
  drone: { cd: 20, L: ['Drone up. Mind the power lines, and the tornado.', 'You have the controls. I have my doubts.'] },
  dronecrash: { cd: 3, L: ['The drone found something solid.', 'That was there before the drone was.'] },
  dronelost: { cd: 3, L: ['The tornado has the drone now. It is not giving it back.'] }, dronebat: { cd: 3, L: ['Battery empty. It is now a very expensive rock.'] },
  scan: { cd: 60, L: ['Dish turning. Hold still, it gets dizzy.', 'Scanning. We are being paid to park.'] }, scanno: { cd: 6, L: ['Stop first. The dish does not like corners.'] }, drop: { cd: 20, L: ['Down and locked. We are now a very heavy doormat.', 'Spikes in. Let it come. It will not like us.'] }
};
let sayT = 0, sayP = 0; const told = {};
function doris(key, prio = 1) {
  const q = LINES[key]; if (!q || !inHunt()) return; const now = performance.now() / 1000, T = told[key] || (told[key] = { t: -1e9, i: R() * q.L.length | 0 });
  if (now - T.t < q.cd || (sayT > 0 && prio <= sayP) || (tut.on && prio < 3 && !tut.free(key))) return; T.t = now; T.i = (T.i + 1) % q.L.length; say(q.L[T.i], prio);
}
function say(t, prio = 1, who = 'DORIS') { sayP = prio; sayT = 1.6 + t.length * .052; hudSay(t, who); snd.radio(); }

/* ---------- awards ---------- */
const AWARDS = {
  first: ['First Light', 'Sell a photo of a tornado.'], close: ['Personal Space', 'Photograph a tornado from very close.'], shot500: ['Cover Shot', 'Sell one photo for $500.'], k1000: ['Four Figures', 'Earn $1,000 in one hunt.'],
  jobs3: ['Overachiever', 'Finish all three contracts in one hunt.'], kinds: ['Collector', 'Photograph every kind of tornado.'], ef5: ['Top of the Scale', 'Photograph an EF5.'], bow: ['Postcard', 'Get a tornado and a rainbow into one frame.'],
  moo: ['Holy Cow', 'Photograph a flying cow.'], cow: ['Wrong Subject', 'Photograph a cow instead of the tornado.'], fly: ['Frequent Flyer', 'Get picked up by a tornado.'], land: ['Any Landing', 'Survive the flight.'],
  airshot: ['In-Flight Magazine', 'Take a photo while airborne.'], inside: ['Inside Job', 'Take a photo inside the vortex.'], zap: ['Thunderstruck', 'Get struck by lightning.'], night: ['Night Shift', 'Earn $500 on a night hunt.'],
  probe: ['Peer Reviewed', 'Get a probe inside a tornado.'], probe5: ['Big Data', 'Get five probes inside tornadoes.'], neighbor: ['Good Neighbor', 'Warn ten farms.'], saved: ['Open Floor Plan', 'Save a family whose house is taken.'],
  scrape: ['It Will Buff Out', 'Get home with the truck below 10%.'], fast: ['What Speed Limit', 'Drive faster than 180 km/h (112 mph).'], km100: ['Long Way Home', 'Drive 100 km (62 miles) in total.'], rank5: ['Household Name', 'Reach the highest rank.'],
  boots: ['Boots on the Ground', 'Sell a photo taken on foot.'], nerves: ['Nerves of Steel', 'Photograph a tornado on foot, from very close.'], cellar: ['Deep Cover', 'Sit out a tornado in a storm cellar.'], swept: ['Carried Away', 'Get swept off your feet by a tornado.'],
  helper: ['Roadside Assistance', 'Help a driver who broke down.'], rescue: ['Way Out', 'Free a family from a blocked cellar.'], petcow: ['Cow Whisperer', 'Pet five cows.'], pie: ['Pie Chart', 'Eat three slices of pie in one hunt.'],
  survey: ['Paperwork', 'Survey ten wrecked buildings.'], hailbag: ['Ice Collector', 'Pick up ten hailstones.'], gnomes: ['No Gnome Left Behind', 'Bring all fourteen gnomes home.'], rocket: ['Rocket Science', 'Hit a tornado with a sensor rocket.'],
  balloon: ['Up, Up and Away', 'Release a weather balloon.'], drone: ['Remote Worker', 'Fly the camera drone.'], aerial: ['Eye in the Sky', 'Sell a photo taken by the drone.'], dronein: ['Last Flight', 'Lose a drone inside a tornado.'],
  selfie: ['Unmanned', 'Sell a photo taken by the tripod.'], scan: ['Radar Love', 'Earn $300 with the radar truck in one hunt.'], eye: ['Come at Me', 'Let an EF3 pass over your anchored vehicle.'], fleet: ['Fleet Manager', 'Own five vehicles.'],
  bed: ['Early to Bed', 'Sleep in your own bed.'], camper: ['Room with a View', 'Sleep in a vehicle.'], couch: ['Couch Potato', 'Watch every TV channel.'], catcher: ['Cow Catcher', 'Catch 25 cows in the TV game.'],
  dog: ['Good Dog', 'Pet Doppler. He insists.'], landlord: ['Landlord', 'Own a home in all three regions.'], cozy: ['Interior Decorator', 'Buy eight pieces of furniture.']
};
function award(k) { if (!AWARDS[k] || save.ach[k]) return; save.ach[k] = save.day; save.rep += 40; toast(`Award: ${AWARDS[k][0]}`, 'award'); snd.award(); store(); }

/* ---------- album: small photos in their own storage key, the least valuable leave first ---------- */
let album = [];
if (hasStore) try { const a = JSON.parse(localStorage.getItem(ALBUM_KEY)); if (Array.isArray(a)) album = a.filter(p => isObj(p) && typeof p.u === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.u) && isFinite(p.v)); } catch (e) { album = []; }
function keepPhotos(shots, card) {
  for (const s of shots) album.push({ v: s.v, u: s.u, d: save.day, k: s.kind, e: s.ef, t: s.tags.slice(0, 5), p: card.place, up: s.up ? 1 : 0 }); album.sort((a, b) => b.v - a.v);
  /* always keep the best photo of every kind */
  const top = new Set(); for (const k in KINDS) { const p = album.find(a => a.k === k); if (p) top.add(p); } while (album.length > 24) { let i = album.length - 1; while (i > 0 && top.has(album[i])) i--; album.splice(i, 1); }
  if (hasStore) for (;;) try { localStorage.setItem(ALBUM_KEY, JSON.stringify(album)); break; } catch (e) { if (album.length < 2) break; album.pop(); }
}

/* ---------- end of a hunt. ok: home safely, hp: truck broken, fly: broken by the fall ---------- */
let result = null, endT = 0;
function finish(kind) {
  if (mode === 'end' || !hunt) return; const ok = kind === 'ok'; if (mode === 'vf' || mode === 'drone') { mode = me === P ? 'drive' : 'walk'; hudMode(); } if (kind === 'gone') award('swept'); if (ok) for (const j of hunt.jobs) if (!j.done && JOBS[j.k].done && JOBS[j.k].done()) finishJob(j);
  const got = ok ? Math.round(hunt.earn) : Math.round(hunt.earn / 2), jobs = hunt.jobs.filter(j => j.done).length, before = rankOf(save.rep), S = save.stats; if (ok) { if (jobs === 3) award('jobs3'); if (got >= 1000) award('k1000'); if (hunt.card.night && got >= 500) award('night'); if (P.hp < 10) award('scrape'); }
  mode = 'end'; release(); save.money += got; save.pend = 0; const record = got > save.best && S.hunts > 0; save.best = Math.max(save.best, got); S.hunts++; S.earned += got; S.km += hunt.km; if (kind === 'hp' || kind === 'fly') S.wrecks++; if (S.km >= 100) award('km100');
  const rep = Math.round(got * .32 + jobs * 25 + hunt.warned.size * 8 + hunt.saved * 25 + hunt.probeHits * 30 + hunt.rescued * 40 + hunt.helped * 20 + hunt.surveys * 4); save.rep += rep; const after = rankOf(save.rep); if (after >= RANKS.length - 1) award('rank5');
  const best = hunt.shots.slice().sort((a, b) => b.v - a.v); keepPhotos(best.slice(0, 4), hunt.card);
  result = { kind, ok, got, full: Math.round(hunt.earn), jobs, rep, record, before, after, best, card: hunt.card, hunt, hp: Math.max(0, Math.round(P.hp)) }; result.head = headline(result);
  save.news = { h: result.head[0], s: result.head[1], d: save.day, k: hunt.card.kind, e: efN(), m: got, p: hunt.card.place, ok }; save.rest = 0; evening = true; if (ok) save.day++; save.tut = true; store(); endPose(kind); endT = ok ? 1.0 : 2.4; hudMode(); snd.end(ok); camFirst = true; view = 'end'; orbit = 0; stageLook = 0;
}
/* leaving early is allowed once the storm is far enough away */
const canLeave = () => !P.fly && !foot.fly && (dT() > 250 || tor.g < .25 || tor.ef < .3);

/* ---------- garage ---------- */
const UPS = {
  engine: ['Engine', 'More speed, quicker off the line.', [150, 400, 900]], armor: ['Armor', 'Less damage, and less for the wind to hold on to.', [150, 400, 900]], radar: ['Radar', 'Longer range. Level 1 shows the projected path.', [150, 400, 900]],
  tires: ['Tires', 'More grip on wet roads and in the fields.', [120, 320, 700]], film: ['Film', 'Four more frames per hunt, each level.', [100, 250, 600]], probe: ['Probes', 'One more probe per hunt, each level.', [150, 350, 800]],
  tele: ['70–200 mm lens', 'For people who like tornadoes from a distance.', [900]], wide: ['10–18 mm lens', 'For people who do not.', [600]]
};
function buyUp(k) { const l = save.up[k], c = UPS[k][2][l]; if (c === undefined || save.money < c) return false; save.money -= c; save.up[k]++; store(); buildTruck(); snd.buy(); buzz(20); return true; }
function buyCar(k) { if (save.cars.includes(k)) { save.car = k; } else { if (save.money < CARS[k].price) return false; save.money -= CARS[k].price; save.cars.push(k); save.car = k; snd.buy(); buzz(20); if (save.cars.length >= 5) award('fleet'); } store(); buildTruck(); return true; }
