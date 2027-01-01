(function () {
  const P = (t, a, b, o) => Object.assign({ t, n: [a, b] }, o || {});
  const W = (path, c) => { const q = path.split(' '), o = []; for (let i = 1; i < q.length; i++) o.push({ t: 'wire', n: [q[i - 1], q[i]], c: c || 'o' }); return o; };
  const S = (id, a, b, c) => ({ id, a, b, c });
  const F = EE.fmt, g = EE.sig;
  const bulb = (a, b, id, o) => P('bulb', a, b, Object.assign({ id, r: 12, w: 3, lab: id }, o || {}));
  // One panel feeding one appliance, used by several sums.
  const oneLoad = (w, icon, lab, o) => [P('mains', '0,2', '0,0', { v: 120, rs: 1e-3, lab: '120 V' }), P('breaker', '0,0', '1,0', { a: 20, c: 'k' }), ...W('1,0 2,0', 'k'), P('load', '2,0', '2,2', Object.assign({ id: 'L', r: 14400 / w, icon, lab, ca: 'k', cb: 'w' }, o || {})), ...W('2,2 1,2 0,2', 'w')];

  const ROOMS = [
    { id: 'garage', name: 'Garage', topic: 'First circuits', tier: 'Basics' },
    { id: 'hall', name: 'Hallway', topic: 'Switches, outlets and safety', tier: 'Basics' },
    { id: 'study', name: 'Study', topic: 'Resistors, LEDs and capacitors', tier: 'Intermediate' },
    { id: 'kitchen', name: 'Kitchen', topic: 'Loads, breakers and GFCIs', tier: 'Intermediate' },
    { id: 'attic', name: 'Attic lab', topic: 'Transistors, rectifiers and signals', tier: 'Advanced' },
    { id: 'panel', name: 'Service panel', topic: '240 V, balance and big loads', tier: 'Advanced' }
  ];
  const L = [];
  const add = (room, o) => { const n = L.filter(l => l.room === room).length + 1; o.room = room; o.n = n; o.id = room + n; L.push(o); };

  /* ================= GARAGE ================= */
  add('garage', {
    kind: 'build', title: 'Close the loop', surf: 'mat', size: [4, 3],
    learn: 'Current only flows around a complete loop: out of the battery’s plus end, through the bulb, and back to minus. Any gap stops it everywhere at once.',
    q: 'Fill both gaps and light the bulb. One item in the tray won’t work.',
    parts: () => [P('battery', '0,2', '0,0', { v: 6, lab: '6 V' }), ...W('0,0 1,0'), ...W('2,0 3,0'), bulb('3,0', '3,2', 'bulb', { lab: '' }), ...W('3,2 2,2'), ...W('1,2 0,2')],
    slots: [S('a', '1,0', '2,0'), S('b', '2,2', '1,2')],
    tray: [{ t: 'rubber', name: 'Rubber band', k: 1 }, { t: 'wire', name: 'Wire', k: 1 }, { t: 'key', name: 'House key', k: 1 }],
    goal: b => b.get('bulb').p > 1 || 'There is still a gap. Rubber is an insulator, so no current gets through it.',
    hints: ['Current needs metal all the way around.', 'A house key is brass. Brass is a metal.'],
    why: 'Metals let charge move, so the key works as well as the wire. Rubber, plastic and dry wood block it. That is why wires are metal inside and plastic outside.',
    sol: { a: 'wire', b: 'key' }
  });
  add('garage', {
    kind: 'predict', trick: true, title: 'The bulb on the branch', surf: 'mat', size: [4, 3],
    learn: 'Two identical bulbs are wired to a battery. Look at where each wire goes before you answer.',
    q: 'You turn on the power. Which bulbs light?',
    parts: () => [P('battery', '0,2', '0,0', { v: 6, lab: '6 V' }), ...W('0,0 1,0 2,0'), bulb('1,0', '1,2', 'A'), bulb('2,0', '2,2', 'B'), ...W('2,2 3,2'), ...W('1,2 0,2')],
    opts: [{ t: 'A and B, equally' , say: 'Trace B’s lower wire. Where does it go?' }, { t: 'Only A', ok: 1 }, { t: 'A bright, B dim', say: 'Dim would mean a little current. Trace B’s lower wire and see if any can get home.' }, { t: 'Neither', say: 'A has a full loop: plus, A, back to minus.' }],
    why: 'B touches the plus side but its other wire goes nowhere, so there is no way back. Connected is not the same as in a loop.'
  });
  add('garage', {
    kind: 'calc', title: 'Ohm’s law', surf: 'mat', size: [4, 3],
    learn: 'Voltage pushes, resistance resists, current is what flows. Know any two and you can find the third.', f: 'I = V ÷ R',
    vars: [[9, 45], [12, 48], [6, 24], [9, 30], [12, 80], [24, 60]],
    make: ([v, r]) => ({
      q: `The battery is ${v} V and the bulb’s resistance is ${r} Ω. How much current flows, in amps?`, ans: v / r, unit: 'A',
      parts: [P('battery', '0,2', '0,0', { v, lab: v + ' V' }), ...W('0,0 1,0'), P('ammeter', '1,0', '2,0', { id: 'M', show: 'i', hide: 1 }), ...W('2,0 3,0'), bulb('3,0', '3,2', 'b', { r, w: v * v / r, lab: r + ' Ω' }), ...W('3,2 2,2 1,2 0,2')],
      traps: [[r / v, 'That’s resistance divided by voltage. Flip it: volts on top.'], [v * r, 'That’s volts times ohms. Divide instead.'], [v / r * 1000, 'Right digits, but that’s in milliamps. The question asks for amps.']],
      work: `I = V ÷ R = ${v} ÷ ${r} = ${g(v / r)} A`
    }),
    hints: ['More push means more current. More resistance means less.', 'Put volts on top and ohms underneath.'],
    why: 'This one rule carries the rest of the game. Small currents are often written in milliamps: 0.2 A is 200 mA.'
  });
  add('garage', {
    kind: 'predict', trick: true, title: 'Twin bulbs', surf: 'mat', size: [4, 3],
    learn: 'Two identical bulbs sit one after the other on a single loop. This is a series circuit.',
    q: 'Current reaches A first, then B. Which one is brighter?',
    parts: () => [P('battery', '0,2', '0,0', { v: 9, lab: '9 V' }), ...W('0,0 1,0'), bulb('1,0', '2,0', 'A', { w: 1.9 }), ...W('2,0 3,0 3,2 2,2'), bulb('2,2', '1,2', 'B', { w: 1.9 }), ...W('1,2 0,2')],
    opts: [{ t: 'A, because it is first', say: 'That would mean A uses up current. Charge isn’t used up: whatever flows into A flows out of it.' }, { t: 'B, because it is last', say: 'Position in the loop doesn’t matter. Compare the current in each.' }, { t: 'They match', ok: 1 }],
    why: 'In one loop, the current is the same everywhere. Bulbs take energy from the charge, not the charge itself. Each bulb gets half the voltage, 4.5 V.'
  });
  add('garage', {
    kind: 'build', title: 'Full brightness', surf: 'mat', size: [3, 3],
    learn: 'Bulbs in series share the battery’s voltage. Bulbs in parallel each connect straight to both battery rails, so each gets all of it.',
    q: 'Use three wires so both bulbs get the full 6 V.',
    parts: () => [P('battery', '0,2', '0,0', { v: 6, lab: '6 V' }), ...W('0,0 1,0'), bulb('1,0', '1,1', 'A', { ls: 'l' }), bulb('2,1', '2,2', 'B', { ls: 'l' }), ...W('0,2 1,2 2,2')],
    slots: [S('a', '1,0', '2,0'), S('b', '2,0', '2,1'), S('c', '1,1', '1,2'), S('d', '1,1', '2,1')],
    tray: [{ t: 'wire', name: 'Wire', k: 3 }],
    goal: b => { const A = b.get('A').p > 2.5, B = b.get('B').p > 2.5; return A && B ? true : A || B ? `Only ${A ? 'A' : 'B'} is at full brightness. The other has the same voltage at both ends, so nothing flows through it.` : b.get('A').p > .3 ? 'Both lit, but dim: they are in series, sharing the 6 V. Give each bulb its own path.' : 'Nothing is lit. Trace from plus to minus and look for the gap.'; },
    hints: ['Every bulb needs its top at plus and its bottom at minus.', 'The wire between the bulbs makes a series circuit. You don’t need it.'],
    why: 'Parallel is how your house is wired: every lamp gets the same voltage, and one going out doesn’t affect the others.',
    sol: { a: 'wire', b: 'wire', c: 'wire' }
  });
  add('garage', {
    kind: 'calc', title: 'How long will it last?', surf: 'mat', size: [4, 3],
    learn: 'Battery capacity is given in milliamp-hours (mAh). A 2,000 mAh battery can supply 2,000 mA for one hour, or 1 mA for 2,000 hours.', f: 'hours = mAh ÷ mA',
    vars: [[2400, 9, 90], [2000, 6, 75], [3000, 12, 96], [1200, 9, 60]],
    make: ([cap, v, r]) => { const i = v / r * 1000, h = cap / i; return {
      q: `A ${v} V flashlight battery holds ${cap.toLocaleString()} mAh. The bulb is ${r} Ω. How many hours will it run?`, ans: h, unit: 'hours',
      parts: [P('battery', '0,2', '0,0', { v, lab: `${v} V, ${cap} mAh` }), ...W('0,0 1,0'), P('switch', '1,0', '2,0', { on: true, c: 'o' }), ...W('2,0 3,0'), bulb('3,0', '3,2', 'b', { r, w: v * v / r, lab: r + ' Ω' }), ...W('3,2 2,2 1,2 0,2')],
      traps: [[cap / (v / r), 'Check units: you divided milliamp-hours by amps. Turn the current into milliamps first.'], [cap / r, 'You divided by the resistance. Find the current first with V ÷ R.'], [i / cap, 'Upside down. Capacity goes on top.']],
      work: `I = ${v} ÷ ${r} = ${g(v / r)} A = ${g(i)} mA<br>Time = ${cap} ÷ ${g(i)} = ${g(h)} hours` }; },
    hints: ['Two steps: find the current, then divide the capacity by it.', 'V ÷ R gives amps. Multiply by 1,000 for milliamps.'],
    why: 'Real batteries fade near the end and lose capacity in the cold, so expect a little less than the sum says.'
  });
  add('garage', {
    kind: 'fault', trick: true, title: 'One dead bulb', surf: 'mat', size: [4, 3],
    learn: 'Old string lights are wired in series, so one burned-out bulb kills them all. A voltmeter will find it. Measure across each bulb in turn.',
    q: 'The battery is good, but nothing lights. Which bulb is dead?',
    parts: R => { const k = R(3); const b = (i, a, c, o) => bulb(a, c, ['A', 'B', 'C'][i], Object.assign({ w: .8 }, o, i === k ? { bad: 'open' } : {})); return [P('battery', '0,2', '0,0', { id: 'bat', v: 9, lab: '9 V' }), P('switch', '0,0', '1,0', { id: 'sw', on: true, lock: 1 }), b(0, '1,0', '2,0'), ...W('2,0 3,0'), b(1, '3,0', '3,2', { ls: 'l' }), b(2, '3,2', '2,2'), ...W('2,2 1,2 0,2')]; },
    suspects: ['bat', 'sw', 'A', 'B', 'C'],
    hints: ['With no current, a good bulb has 0 V across it.', 'Put one probe on each side of a bulb. The full 9 V shows up across the break.'],
    why: 'No current means no voltage drop in the good bulbs, so the whole 9 V appears across the gap. A reading of 0 V means that part is fine. Many people expect the opposite.'
  });

  /* ================= HALLWAY ================= */
  add('hall', {
    kind: 'build', trick: true, title: 'Where does the switch go?', surf: 'wall', ac: 1, size: [4, 3],
    learn: 'House wiring has a hot wire (black, 120 V) and a neutral (white, near 0 V). The lamp needs both. A switch in either one turns the lamp off, but only one place is safe.',
    q: 'Place the switch and the wire nut so the lamp is safe to change when it’s off.',
    parts: () => [P('mains', '0,2', '0,0', { id: 'src', v: 120, lab: '120 V' }), ...W('0,0 1,0', 'k'), ...W('2,0 3,0', 'k'), P('bulb', '3,0', '3,2', { id: 'lamp', r: 240, w: 60, lab: '60 W', ca: 'k', cb: 'w', ls: 'l' }), ...W('3,2 2,2', 'w'), ...W('1,2 0,2', 'w')],
    slots: [S('hot', '1,0', '2,0'), S('neu', '2,2', '1,2', 'w')],
    tray: [{ t: 'switch', name: 'Switch', k: 1, on: true }, { t: 'splice', name: 'Wire nut', k: 1 }],
    goal: b => {
      const sw = b.slot('hot') && b.slot('hot').t === 'switch' ? 'hot' : 'neu';
      if (!b.slot('hot') || !b.slot('neu')) return 'The loop still has a gap. Fill both places.';
      const on = b.run(q => q('#' + sw).on = true), off = b.run(q => q('#' + sw).on = false);
      if (on.get('lamp').p < 30) return 'The lamp never lights.';
      return Math.abs(off.v['3,0']) < 60 || 'The lamp goes off, but its socket is still at 120 V. Someone changing the bulb could get a shock.';
    },
    hints: ['With the switch off, which side of it does the lamp stay connected to?', 'The switch should cut off the 120 V side.'],
    why: 'Switch the hot, never the neutral. Both ways turn the lamp off, so a wrong one can go unnoticed for years.',
    sol: { hot: 'switch', neu: 'splice' }
  });
  add('hall', {
    kind: 'predict', trick: true, title: 'Know your outlet', scene: 'outlet',
    learn: 'A standard US outlet has two slots and a round hole. They are different shapes for a reason.',
    q: 'Which opening is at 120 V?',
    opts: [{ t: 'The tall slot', say: 'Taller looks more serious, but that one is the neutral.' }, { t: 'The short slot', ok: 1 }, { t: 'The round hole', say: 'That’s ground. It carries current only when something has gone wrong.' }, { t: 'Both slots', say: 'You need a difference in voltage to drive current, so they can’t both be at 120 V.' }],
    why: 'Short slot is hot, tall slot is neutral, round hole is ground. Polarized plugs have one wide blade so a lamp’s switch always lands on the hot side.'
  });
  add('hall', {
    kind: 'calc', title: 'Space heater', surf: 'wall', ac: 1, size: [3, 3],
    learn: 'Power is how fast energy is used, in watts. Appliance labels list watts, but breakers and wires care about amps.', f: 'P = V × I, so I = P ÷ V',
    vars: [[1500, 'heater', 'space heater'], [1200, 'toaster', 'toaster'], [900, 'coffee', 'coffee maker'], [1800, 'fryer', 'air fryer'], [600, 'washer', 'washing machine']],
    make: ([w, ic, nm]) => ({ q: `A ${w.toLocaleString()} W ${nm} is plugged into a 120 V outlet. How many amps does it draw?`, ans: w / 120, unit: 'A', parts: oneLoad(w, ic, w + ' W'),
      traps: [[w * 120, 'You multiplied. Watts already include the volts, so divide them out.'], [120 / w, 'Upside down. Watts go on top.'], [14400 / w, 'That’s the resistance in ohms. Find watts ÷ volts.']],
      work: `I = P ÷ V = ${w} ÷ 120 = ${g(w / 120)} A` }),
    hints: ['Divide watts by volts.'],
    why: 'A 1,500 W heater takes most of a 15 A circuit by itself. Add a hair dryer and the breaker trips.'
  });
  add('hall', {
    kind: 'predict', trick: true, title: 'Bird on a wire', scene: 'bird',
    learn: 'A bird lands on a bare 7,200 V power line and is perfectly fine.',
    q: 'Why isn’t the bird hurt?',
    opts: [{ t: 'Its feet are insulators', say: 'Bird feet conduct. Something else protects it.' }, { t: 'Both feet are at the same voltage', ok: 1 }, { t: 'Birds have very high resistance', say: 'Not high enough. Put one foot on a grounded pole and the bird would be in serious trouble.' }, { t: 'Power lines carry no current at the top', say: 'The whole wire carries current, all the way around.' }],
    why: 'Current is driven by a difference in voltage. The wire between its feet drops almost nothing, so almost no current goes through the bird. Never try this yourself: you are usually touching the ground, which is the other side of the circuit.'
  });
  const spdt = (c, x, y, m, o) => Object.assign({ t: 'spdt', n: m ? [`${x + 1},${y}`, `${x},${y - 1}`, `${x},${y + 1}`] : [`${x - 1},${y}`, `${x},${y - 1}`, `${x},${y + 1}`], x, y, mirror: m, pos: 0, c: 'k' }, o);
  add('hall', {
    kind: 'build', title: 'Two switches, one light', surf: 'wall', ac: 1, size: [4, 4],
    learn: 'Hallway lights often have a switch at each end. Each is a 3-way switch: it connects one wire to either of two others. The pair of wires between them are called travelers.',
    q: 'Run two travelers so that flipping either switch always changes the light. Tap a switch to flip it.',
    parts: () => [P('mains', '0,3', '0,2', { id: 'src', v: 120, lab: '', c: 'w' }), ...W('0,2 0,1', 'k'), spdt('k', 1, 1, false, { id: 's1' }), spdt('k', 2, 1, true, { id: 's2', pos: 1 }), P('bulb', '3,1', '3,3', { id: 'lamp', r: 240, w: 60, lab: '', ca: 'k', cb: 'w' }), ...W('3,3 2,3 1,3 0,3', 'w')],
    slots: [S('top', '1,0', '2,0'), S('bot', '1,2', '2,2'), S('j1', '1,2', '1,3'), S('j2', '2,2', '2,3')],
    tray: [{ t: 'wire', name: 'Traveler', k: 2, c: 'r' }],
    goal: b => {
      const lit = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([x, y]) => { const r = b.run(q => { q('s1').pos = x; q('s2').pos = y; }); return r.get('src').i > 50 ? 'short' : r.get('lamp').p > 30 ? 1 : 0; });
      if (lit.includes('short')) return 'In one switch position, hot connects straight to neutral. That’s a short circuit.';
      if (!lit.includes(1)) return 'The light never comes on in any position.';
      return lit[0] !== lit[1] && lit[0] !== lit[2] && lit[3] !== lit[1] && lit[3] !== lit[2] || 'It works in one position only. A person at the other end can’t always turn it on.';
    },
    after: 'Flip both switches and watch.',
    hints: ['Travelers run from one switch to the other.', 'Connect top to top and bottom to bottom.'],
    why: 'The light is on when both switches point to the same traveler. Either flip breaks or makes the match. Engineers call this logic XNOR, and you’ll meet its opposite in the attic.',
    sol: { top: 'wire', bot: 'wire' }
  });
  add('hall', {
    kind: 'calc', title: 'What does it cost?', surf: 'wall', ac: 1, size: [3, 3],
    learn: 'Your bill counts energy, not power. One kilowatt-hour (kWh) is 1,000 watts running for one hour.', f: 'cost = kW × hours × rate',
    vars: [[60, 5, 30, 18], [100, 8, 30, 20], [75, 4, 30, 16], [1500, 3, 30, 18]],
    make: ([w, h, d, c]) => { const k = w / 1000 * h * d; return { q: `A ${w} W ${w > 500 ? 'heater' : 'bulb'} runs ${h} hours a day for ${d} days. Power costs ${c} cents per kWh. What does that add to the bill, in dollars?`, ans: k * c / 100, unit: 'dollars', tol: .012,
      parts: w > 500 ? oneLoad(w, 'heater', w + ' W') : oneLoad(w, 'lights', w + ' W'),
      traps: [[k * c, 'That’s in cents. Divide by 100.'], [w * h * d * c / 100, 'You used watts. Turn them into kilowatts first by dividing by 1,000.'], [k, 'That’s the energy in kWh. Now multiply by the price.'], [w / 1000 * h * c / 100, 'That’s one day. The question covers the whole ' + d + ' days.']],
      work: `Energy = ${w / 1000} kW × ${h} × ${d} = ${g(k)} kWh<br>Cost = ${g(k)} × $${(c / 100).toFixed(2)} = $${(k * c / 100).toFixed(2)}` }; },
    hints: ['Change watts to kilowatts first.', 'Find total hours, multiply by kW, then by the price in dollars.'],
    why: 'A 9 W LED gives about the same light as a 60 W bulb for around a seventh of the cost. Anything that makes heat dominates the bill.'
  });
  add('hall', {
    kind: 'order', trick: true, title: 'Before you touch a wire',
    learn: 'You’re about to replace a switch. Electricians follow a strict order, and one step surprises most people.',
    q: 'Tap the steps in the right order.',
    steps: ['Turn off the breaker and label it', 'Check your tester on an outlet you know is live', 'Test the wires you’ll be working on', 'Check your tester on the live outlet again', 'Start the work'],
    hints: ['A dead tester and a dead wire look exactly the same.', 'The tester gets checked on a live outlet twice: just before and just after the real test.'],
    say: { 2: 'How do you know the tester works? Prove it on something live first.', 4: 'Not yet. Something still needs checking first.', 3: 'The second check comes right after testing your wires.', 1: 'Make the circuit safe before anything else.', 0: 'That step comes earlier.' },
    why: 'This is the live-dead-live test. If the tester’s battery dies between checks, it would call a live wire safe. The second check catches that.'
  });

  /* ================= STUDY ================= */
  const target = [4700, 220, 1000, 330, 10000, 560, 68000, 1500, 82, 270000];
  add('study', {
    kind: 'bands', title: 'Read the stripes', vars: target,
    learn: 'Resistor values are painted on as colors. The first two bands are digits. The third says how many zeros to add. Gold at the end means within 5%.',
    f: 'Black 0, brown 1, red 2, orange 3, yellow 4, green 5, blue 6, violet 7, grey 8, white 9',
    q: r => `Paint a ${F(r, 'Ω')} resistor. Tap a band, then a color.`,
    hints: ['Write the value out in full, like 4,700. The first two digits are the first two bands.', 'Count the zeros left after those two digits. That’s the third band.'],
    why: 'Digit, digit, zeros. A third band of brown means one zero, not “1”. That’s the slip people make most.'
  });
  add('study', {
    kind: 'build', title: 'Save the LED', surf: 'esd', size: [4, 3],
    learn: 'An LED is not a bulb. It drops a nearly fixed voltage, about 2 V for red, and lets current run away above that. It needs a resistor to limit current, and it works only one way around.',
    q: 'Light the LED at a healthy 10 to 25 mA. Two slots, and you choose the order.',
    parts: () => [P('battery', '0,2', '0,0', { v: 9, lab: '9 V' }), ...W('0,0 1,0'), ...W('2,0 3,0'), ...W('3,2 2,2 1,2 0,2')],
    slots: [S('a', '1,0', '2,0'), S('b', '3,0', '3,2')],
    tray: [{ t: 'led', name: 'Red LED', k: 1, vf: 2, polar: 1, flipFirst: 1, id: 'led' }, { t: 'resistor', r: 47, name: '47 Ω', k: 1 }, { t: 'resistor', r: 390, name: '390 Ω', k: 1 }, { t: 'resistor', r: 10000, name: '10 kΩ', k: 1 }],
    goal: b => { const l = b.get('led'); if (!l) return 'There’s no LED in the circuit.'; if (!b.slot('a') || !b.slot('b')) return 'There’s still a gap in the loop.'; const m = l.i * 1000; return m >= 10 && m <= 25 ? true : m < 1e-3 ? 'The LED is backwards. Tap it, then Flip. The bar on the symbol faces minus.' : `Only ${g(m)} mA. That resistor is too big, so the LED barely glows.`; },
    hints: ['The resistor gets what the LED leaves: 9 − 2 = 7 V.', '7 V ÷ 390 Ω is about 18 mA.', 'The triangle points the way current flows, away from plus.'],
    why: 'The resistor can go before or after the LED. In a single loop the current is the same everywhere, so it protects from either side.',
    sol: { a: 'led', b: 'resistor:390' }
  });
  add('study', {
    kind: 'calc', title: 'Pick the resistor', surf: 'esd', size: [4, 3],
    learn: 'The LED takes its share of the voltage first. The resistor has to drop whatever is left.', f: 'R = (V − V of LED) ÷ I',
    vars: [[12, 3.2, 20, 'blue'], [9, 2, 20, 'red'], [5, 3, 10, 'white'], [12, 2.1, 15, 'yellow'], [5, 1.9, 12, 'red']],
    make: ([v, f, i, col]) => { const r = (v - f) / (i / 1000); return { q: `A ${col} LED drops ${f} V and wants ${i} mA. The supply is ${v} V. What resistor do you need, in ohms?`, ans: r, unit: 'Ω',
      parts: [P('battery', '0,2', '0,0', { v, lab: v + ' V' }), ...W('0,0 1,0'), P('resistor', '1,0', '2,0', { id: 'R', r, lab: '?' }), ...W('2,0 3,0'), P('led', '3,0', '3,2', { id: 'D', vf: f, col, lab: f + ' V' }), ...W('3,2 2,2 1,2 0,2')],
      traps: [[v / (i / 1000), 'You gave the resistor the whole supply. Take away the LED’s voltage first.'], [(v - f) / i, 'The current is in milliamps. Divide it by 1,000 before you use it.'], [(v - f) * i / 1000, 'You multiplied. Ohms = volts ÷ amps.'], [f / (i / 1000), 'That uses the LED’s voltage. The resistor gets the rest.']],
      work: `Resistor voltage = ${v} − ${f} = ${g(v - f)} V<br>R = ${g(v - f)} ÷ ${i / 1000} = ${g(r)} Ω` }; },
    hints: ['Subtract the LED’s voltage from the supply.', 'Turn milliamps into amps, then divide.'],
    why: 'Resistors come in standard sizes, so you’d buy the next one up. A bit more resistance only makes the LED slightly dimmer and a lot safer.'
  });
  add('study', {
    kind: 'build', trick: true, title: 'Three to make 150', surf: 'esd', size: [4, 3],
    learn: 'Resistors in series add up. Resistors in parallel give current more paths, so the total goes down. Two equal resistors in parallel make half of one.', f: 'Series: R₁ + R₂    Two equal in parallel: R ÷ 2',
    q: 'Use all three 100 Ω resistors to make exactly 150 Ω. The meter should read 60 mA.',
    parts: () => [P('battery', '0,2', '0,0', { id: 'bat', v: 9, lab: '9 V' }), ...W('1,0 1,1'), ...W('2,0 2,1'), ...W('3,0 3,2 2,2'), P('ammeter', '2,2', '1,2', { id: 'M', show: 'i' }), ...W('1,2 0,2')],
    slots: [S('s1', '0,0', '1,0'), S('p1', '1,0', '2,0'), S('p2', '1,1', '2,1'), S('s2', '2,0', '3,0')],
    tray: [{ t: 'resistor', r: 100, name: '100 Ω', k: 3 }, { t: 'wire', name: 'Wire', k: 1 }],
    goal: b => { const i = Math.abs(b.get('M').i); return Math.abs(i - .06) < .001 || (i < 1e-4 ? 'No current. There’s a gap in the loop.' : `That makes ${g(9 / i)} Ω. You need 150 Ω.`); },
    hints: ['150 is 100 + 50. How do you get 50?', 'Two in parallel make 50. Put the third in series with them.'],
    why: '100 in series with (100 parallel 100) is 100 + 50 = 150 Ω. Adding a resistor in parallel lowers the total because it opens another path, like another checkout lane.',
    sol: { s1: 'resistor:100', p1: 'resistor:100', p2: 'resistor:100', s2: 'wire' }
  });
  add('study', {
    kind: 'calc', title: 'Voltage divider', surf: 'esd', size: [4, 3],
    learn: 'Two resistors in series split the supply in proportion to their size. The bigger one gets the bigger share. Sensors and volume knobs work this way.', f: 'Vout = V × R2 ÷ (R1 + R2)',
    vars: [[9, 1000, 2000], [12, 3000, 1000], [5, 2200, 3300], [10, 4700, 300], [12, 1000, 5000]],
    make: ([v, a, c]) => ({ q: `${v} V feeds R1 = ${F(a, 'Ω')}, then R2 = ${F(c, 'Ω')}. What does the meter across R2 read?`, ans: v * c / (a + c), unit: 'V',
      parts: [P('battery', '0,2', '0,0', { v, lab: v + ' V' }), ...W('0,0 1,0 2,0'), P('resistor', '2,0', '2,1', { r: a, lab: 'R1 ' + F(a, 'Ω'), ls: 'l' }), P('resistor', '2,1', '2,2', { r: c, lab: 'R2 ' + F(c, 'Ω'), ls: 'l' }), ...W('2,1 3,1'), P('volt', '3,1', '3,2', { id: 'M', r: 1e8, show: 'v', hide: 1, ls: 'l' }), ...W('3,2 2,2 1,2 0,2')],
      traps: [[v * a / (a + c), 'That’s the voltage across R1. The meter is on R2.'], [v * c / a, 'Divide by the total, R1 + R2, not R1 alone.'], [v / 2, 'It’s only half if the two are equal.']],
      work: `Vout = ${v} × ${c} ÷ (${a} + ${c}) = ${g(v * c / (a + c))} V` }),
    hints: ['Add the two resistors. What fraction of the total is R2?', 'Multiply that fraction by the supply.'],
    why: 'Swap one resistor for a light or heat sensor and the output follows the light or heat. It works well as long as almost no current is taken from the middle. The attic shows what happens when it isn’t.'
  });
  add('study', {
    kind: 'predict', trick: true, title: 'The capacitor puzzle', surf: 'esd', size: [4, 3], live: 1,
    learn: 'A capacitor is two metal plates with an insulator between them. Charge can pile up on the plates but can’t cross.',
    q: 'The capacitor is empty. What does the bulb do when the switch closes?',
    parts: () => [P('battery', '0,2', '0,0', { v: 9, lab: '9 V' }), ...W('0,0 1,0'), P('switch', '1,0', '2,0', { id: 'sw', on: false }), ...W('2,0 3,0'), bulb('3,0', '3,2', 'b', { r: 100, w: .6, lab: '100 Ω', ls: 'l' }), ...W('3,2 2,2'), P('cap', '2,2', '1,2', { id: 'C', c: .01, lab: '10,000 µF' }), ...W('1,2 0,2')],
    reveal: b => { b.get('sw').on = true; },
    opts: [{ t: 'Stays off: there’s a gap', say: 'There is a gap, but the plates can still fill up. Filling is a current.' }, { t: 'Stays on', say: 'The plates fill up. Once they match the battery, nothing pushes any more.' }, { t: 'Flashes, then fades out', ok: 1 }, { t: 'Fades in slowly', say: 'The reverse. An empty capacitor acts like a plain wire at the first instant.' }],
    after: 'Tap the switch to open it. The charge stays. Touching a charged capacitor can hurt even with the power off.',
    why: 'Current flows while the capacitor charges, then stops at 9 V. Big capacitors in microwaves and power supplies can hold a dangerous charge long after unplugging.'
  });
  add('study', {
    kind: 'fault', trick: true, title: 'The LED that won’t', surf: 'esd', size: [4, 3], pad: 16,
    learn: 'Two LEDs share a 9 V supply, each with its own resistor. The red one is dark. You have a voltmeter, and an ammeter is already in the dark branch.',
    q: 'Which part has failed? Read the ammeter first, then measure.',
    parts: R => { const k = R(3); return [P('battery', '0,2', '0,0', { id: 'bat', v: 9, lab: '9 V' }), ...W('0,0 1,0 2,0 3,0'), P('resistor', '1,0', '1,1', { id: 'R1', r: 390, lab: 'R1', ls: 'l' }), P('led', '1,1', '1,2', { id: 'D1', col: 'green', vf: 2.1, lab: 'D1', ls: 'l' }), P('resistor', '3,0', '3,1', Object.assign({ id: 'R2', r: 390, lab: 'R2', ls: 'l' }, k === 1 ? { bad: 'open' } : {})), P('led', '3,1', '3,2', Object.assign({ id: 'D2', col: 'red', lab: 'D2', ls: 'l' }, k === 1 ? {} : { bad: k ? 'open' : 'short' })), P('ammeter', '3,2', '2,2', { id: 'M', show: 'i' }), ...W('2,2 1,2 0,2')]; },
    suspects: ['bat', 'R1', 'D1', 'R2', 'D2'],
    hints: ['Current flowing but no light? Something is letting it pass without doing its job.', 'No current? Then the full 9 V sits across whichever part is open.', 'A working red LED that carries current always has about 2 V across it.'],
    why: 'Two readings settle it. No current, and 9 V across a part: that part is open. Current flowing, and 0 V across the LED: the LED is shorted, so charge slips through without making light. Voltage alone can’t tell a shorted LED from an open resistor.'
  });

  /* ================= KITCHEN ================= */
  add('kitchen', {
    kind: 'calc', title: 'Breakfast rush', surf: 'wall', ac: 1, size: [4, 3],
    learn: 'Everything plugged into one circuit adds up at the breaker. Kitchen counter circuits are 20 A at 120 V.', f: 'I = total watts ÷ 120',
    vars: [[['toaster', 900], ['microwave', 1200], ['coffee', 840]], [['toaster', 1080], ['coffee', 600], ['lights', 120]], [['fryer', 1500], ['coffee', 900], ['microwave', 960]]],
    make: a => { const t = a.reduce((s, x) => s + x[1], 0), i = t / 120; return { q: `All three run at once. How many amps flow through the 20 A breaker?`, ans: i, unit: 'A',
      parts: [P('mains', '0,2', '0,0', { v: 120, lab: '120 V' }), P('breaker', '0,0', '1,0', { a: 20, c: 'k', lab: '20 A', ls: 't' }), ...W('1,0 2,0 3,0', 'k'), ...a.map((x, k) => P('load', `${k + 1},0`, `${k + 1},2`, { r: 14400 / x[1], icon: x[0], lab: x[1] + ' W', ca: 'k', cb: 'w', ls: 'b' })), ...W('3,2 2,2 1,2 0,2', 'w')],
      traps: [[t, 'That’s total watts. Divide by 120 V to get amps.'], [Math.max(...a.map(x => x[1])) / 120, 'That’s only the biggest one. Add all three.']],
      work: `Total = ${a.map(x => x[1]).join(' + ')} = ${t} W<br>I = ${t} ÷ 120 = ${g(i)} A` + (i > 20 ? ', so the breaker trips' : ', so the breaker holds') }; },
    hints: ['Add the watts first.', 'Then divide by 120.'],
    why: 'Parallel loads add current, not voltage. Breakers also allow short overloads: a few amps over can take minutes to trip, while a short circuit trips at once.'
  });
  add('kitchen', {
    kind: 'panel', mode: 'limit', title: 'Everything on', trick: true,
    learn: 'You have two 20 A kitchen circuits and five appliances. The panel won’t show you amps until you turn it on.', f: '20 A × 120 V = 2,400 W per circuit',
    q: 'Run all five at once without tripping either breaker.',
    items: [['kettle', 'Kettle', 1500], ['fryer', 'Air fryer', 1350], ['microwave', 'Microwave', 1000], ['coffee', 'Coffee maker', 700], ['fridge', 'Fridge', 150]],
    bins: ['Circuit A', 'Circuit B'], limit: 20, sol: [0, 1, 1, 0, 0],
    hints: ['The five add up to 4,700 W. Each side can hold 2,400, so there’s almost no slack.', 'Start with the air fryer. Only one partner fits with almost nothing left over.'],
    why: 'Air fryer + microwave is 2,350 W. Kettle + coffee maker + fridge is also 2,350 W, or 19.6 A a side. That’s why US kitchens must have at least two 20 A countertop circuits.'
  });
  add('kitchen', {
    kind: 'predict', trick: true, title: 'The quiet danger', scene: 'breakerwire',
    learn: 'Someone kept tripping a 15 A breaker, so they swapped in a 20 A one. It never trips now. The wire in the wall is 14 AWG.',
    q: 'What is the problem?',
    opts: [{ t: 'None. It stopped tripping', say: 'The breaker was doing its job. Ask what it was protecting.' }, { t: 'Appliances will get too much current', say: 'Appliances draw only what they need. A bigger breaker doesn’t push more into them.' }, { t: 'The wire can overheat and nothing will trip', ok: 1 }, { t: 'The voltage will be too high', say: 'A breaker doesn’t change voltage.' }],
    why: 'A breaker protects the wire in the wall. At 19 A, this wire is over its 15 A rating and the 20 A breaker never notices. Match them: 15 A with 14 AWG, 20 A with 12 AWG, 30 A with 10 AWG copper.'
  });
  add('kitchen', {
    kind: 'build', trick: true, title: 'The toaster bites', surf: 'wall', ac: 1, size: [4, 3],
    learn: 'A hot wire has come loose inside this toaster and is touching its metal case. Anyone who touches the case could be shocked.',
    q: 'Connect the metal case so the breaker trips right away.',
    parts: () => [P('mains', '0,2', '0,0', { id: 'src', v: 120, lab: '120 V' }), P('breaker', '0,0', '1,0', { id: 'br', a: 20, c: 'k', lab: '20 A', ls: 't' }), ...W('1,0 2,0', 'k'), P('load', '2,0', '2,2', { id: 'T', r: 14.4, icon: 'toaster', lab: 'Toaster', ca: 'k', cb: 'w', ls: 'l' }), P('fault', '2,0', '3,0', { r: .05, lab: 'Loose wire', ls: 't' }), ...W('3,2 2,2', 'g'), ...W('2,2 1,2 0,2', 'w')],
    slots: [S('g', '3,0', '3,2', 'g')],
    slotLabel: 'Case',
    tray: [{ t: 'rod', r: 25, name: 'Ground rod, 25 Ω', k: 1 }, { t: 'gnd', r: .05, name: 'Ground wire', k: 1 }, { t: 'mat', name: 'Rubber mat', k: 1 }],
    wantTrip: 1,
    goal: b => b.ev.some(e => e.kind === 'trip') || (b.slot('g') && b.slot('g').t === 'rod' ? `Through 25 Ω of dirt you only get 120 ÷ 25 = 4.8 A. Add the toaster’s 8.3 A and a 20 A breaker just sits there, with the case still live.` : 'The breaker holds and the case is still at 120 V. A mat protects only whoever stands on it.'),
    hints: ['To trip, the breaker needs far more than 20 A. That takes a very low resistance.', 'Work out 120 V ÷ 25 Ω for the ground rod.'],
    why: 'The ground wire gives fault current a path of well under 1 Ω back to the panel, so hundreds of amps flow and the breaker opens in a fraction of a second. Ground rods are for lightning and surges, not for tripping breakers.',
    sol: { g: 'gnd' }
  });
  add('kitchen', {
    kind: 'calc', title: 'The missing milliamps', scene: 'gfci',
    learn: 'A GFCI outlet compares current going out on hot with current coming back on neutral. If they differ, some is leaking somewhere else, maybe through a person. It trips at about 5 mA.', f: 'leak = out − back',
    vars: [[6.5, 6.492, 'pump', 'disposal'], [10, 9.988, 'kettle', 'kettle'], [1.25, 1.247, 'coffee', 'coffee grinder'], [8.2, 8.18, 'toaster', 'toaster']],
    make: ([o, n, ic, nm]) => { const l = (o - n) * 1000; return { q: `The ${nm} draws ${o.toFixed(3)} A on the hot wire and ${n.toFixed(3)} A comes back on neutral. How much is leaking, in milliamps?`, ans: l, unit: 'mA', sceneArgs: { icon: ic, out: o.toFixed(3) + ' A', back: n.toFixed(3) + ' A', leak: g(l) + ' mA' },
      traps: [[o - n, 'That’s in amps. Multiply by 1,000.']], work: `Leak = ${o.toFixed(3)} − ${n.toFixed(3)} = ${(o - n).toFixed(3)} A = ${g(l)} mA<br>${l > 6 ? 'Over the trip point, so the GFCI shuts off.' : 'Below about 5 mA, so the GFCI stays on.'}` }; },
    hints: ['Subtract, then turn amps into milliamps.'],
    why: 'A 20 A breaker would never notice 8 mA. But around 10 mA can lock your grip and about 50 to 100 mA through the chest can stop a heart. That’s why kitchens and bathrooms need GFCIs.'
  });
  add('kitchen', {
    kind: 'predict', trick: true, title: 'When a GFCI can’t help', scene: 'gfci', sceneArgs: { icon: 'toaster', out: '?', back: '?' },
    learn: 'A GFCI trips when current out and current back don’t match. Keep that in mind.',
    q: 'In which case will the GFCI NOT trip?',
    opts: [{ t: 'Touching hot while holding a metal faucet', say: 'Current leaves through the plumbing and never returns on neutral. The GFCI sees that and trips.' }, { t: 'A hair dryer falls in a full sink', say: 'Current leaks through the water to the grounded drain, so the GFCI should trip. Never reach in for it, though.' }, { t: 'Touching hot and neutral at once, standing on dry wood', ok: 1 }, { t: 'Hot wire touches a grounded metal case', say: 'Current returns on the ground wire instead of neutral. That’s a mismatch, so it trips.' }],
    why: 'To the GFCI, a person across hot and neutral looks exactly like an appliance: all the current that leaves comes back. It’s a superb backup, never a reason to work on a live circuit.'
  });
  add('kitchen', {
    kind: 'calc', trick: true, title: 'The imported kettle', surf: 'wall', ac: 1, size: [3, 3],
    learn: 'You bring home a kettle made for 240 V and plug it into 120 V with an adapter. Its resistance doesn’t change.', f: 'P = V² ÷ R',
    vars: [[2000, 240], [2880, 240], [1200, 240]],
    make: ([w, v]) => { const r = v * v / w, p = 14400 / r; return { q: `The label says ${w.toLocaleString()} W at ${v} V. How many watts will it really use at 120 V?`, ans: p, unit: 'W', parts: oneLoad(p, 'kettle', `${v} V kettle`),
      traps: [[w / 2, 'Half the voltage also means half the current. Both drop, so power falls twice over.'], [w, 'The label is only true at 240 V.'], [w * 4, 'Less voltage can’t make more power.']],
      work: `R = V² ÷ P = ${v}² ÷ ${w} = ${g(r)} Ω<br>P = 120² ÷ ${g(r)} = ${g(p)} W` }; },
    hints: ['Find the resistance from the label: R = V² ÷ P.', 'Then use that resistance with 120 V.'],
    why: 'Half the voltage gives a quarter of the power, so your tea takes about four times as long. Going the other way, a 120 V kettle on 240 V would try to run at four times its power and burn out.'
  });

  /* ================= ATTIC ================= */
  add('attic', {
    kind: 'calc', title: 'Time constant', scene: 'scope',
    learn: 'A capacitor charging through a resistor fills quickly at first, then slower and slower. The time constant τ (tau) is how long it takes to reach 63% of the supply.', f: 'τ = R × C',
    vars: [[100000, 47], [10000, 100], [220000, 10], [47000, 220], [1000, 470]],
    make: ([r, c]) => { const t = r * c / 1e6; return { q: `A ${F(r, 'Ω')} resistor charges a ${c} µF capacitor. What is the time constant, in seconds?`, ans: t, unit: 's',
      sceneArgs: { fn: x => x < .05 ? 0 : 1 - Math.exp(-(x - .05) * 5.26), lo: -.05, hi: 1.12, cap: 'Capacitor voltage while charging, 9 V supply', marks: [{ y: .632, t: '63% = 5.7 V' }, { x: .05 + .19, t: 'τ = ' + F(t, 's').replace(' s', '') + ' s', after: 1 }] },
      traps: [[r * c, 'You used microfarads as farads. Multiply by 0.000001.'], [t * 1000, 'That’s milliseconds. The question asks for seconds.'], [r * c / 1000, 'Micro means a millionth, not a thousandth.'], [5 * t, 'That’s the time to charge fully. The time constant is one fifth of that.']],
      work: `C = ${c} µF = ${(c / 1e6).toFixed(6).replace(/0+$/, '')} F<br>τ = ${r} × ${(c / 1e6).toFixed(6).replace(/0+$/, '')} = ${g(t)} s<br>Nearly full after 5τ = ${g(5 * t)} s` }; },
    hints: ['Turn µF into farads: divide by 1,000,000.', 'Multiply ohms by farads and you get seconds.'],
    why: 'Each τ closes 63% of the gap that’s left, so after five the capacitor is over 99% full. Timers, turn signals and touch screens all rely on this curve.'
  });
  add('attic', {
    kind: 'predict', trick: true, title: 'The divider that sags', surf: 'esd', size: [4, 3], pre: 1,
    learn: 'Two 10 kΩ resistors split 10 V, so the meter reads 5 V. Now you want to power a small sensor board from it. The board acts like 1 kΩ.',
    q: 'You close the switch. What does the meter read?',
    parts: () => [P('battery', '0,2', '0,0', { v: 10, lab: '10 V' }), ...W('0,0 1,0'), P('resistor', '1,0', '1,1', { r: 10000, lab: '10 kΩ', ls: 'l' }), P('resistor', '1,1', '1,2', { r: 10000, lab: '10 kΩ', ls: 'l' }), ...W('1,1 2,1'), P('volt', '2,1', '2,2', { id: 'M', r: 1e8, show: 'v', ls: 'l' }), P('switch', '2,1', '3,1', { id: 'sw', on: false, lock: 1 }), P('load', '3,1', '3,2', { id: 'S', r: 1000, icon: 'sensor', lab: '1 kΩ', ls: 'l' }), ...W('3,2 2,2 1,2 0,2')],
    reveal: b => { b.get('sw').on = true; },
    opts: [{ t: 'Still 5 V', say: 'The sensor is now in parallel with the lower resistor. Does that change the split?' }, { t: 'About 4.5 V', say: 'The effect is much bigger. What is 10 kΩ in parallel with 1 kΩ?' }, { t: 'About 0.8 V', ok: 1 }, { t: '0 V', say: 'It falls a lot, but current still flows through the sensor, so there must be some voltage.' }],
    why: '10 kΩ parallel 1 kΩ is 909 Ω. The split becomes 10 × 909 ÷ 10,909 = 0.83 V. Dividers are for signals, not power. Use a regulator to run things.'
  });
  add('attic', {
    kind: 'build', title: 'Small signal, big motor', surf: 'esd', size: [4, 4],
    learn: 'A transistor is a switch run by current. A small current into the base lets one about 100 times bigger flow from collector to emitter. Motors kick back a voltage spike when switched off, so they need a diode to absorb it.',
    q: 'The motor needs 200 mA. Choose the base resistor, and fit the diode the right way around.',
    parts: () => [P('battery', '3,3', '3,0', { id: 'bat', v: 12, lab: '12 V', ls: 'l' }), ...W('3,0 2,0 1,0'), P('motor', '2,0', '2,1', { id: 'M', r: 60, lab: '' }), ...W('1,1 2,1'), { t: 'npn', id: 'Q', n: ['1,2', '2,1', '2,3'], x: 2, y: 2, beta: 100 }, P('battery', '0,3', '0,2', { id: 'sig', v: 5, lab: '5 V', ls: 'r' }), ...W('0,3 1,3 2,3 3,3')],
    slots: [S('rb', '0,2', '1,2'), S('d', '1,1', '1,0')],
    tray: [{ t: 'resistor', r: 10, name: '10 Ω', k: 1 }, { t: 'resistor', r: 1000, name: '1 kΩ', k: 1 }, { t: 'resistor', r: 100000, name: '100 kΩ', k: 1 }, { t: 'diode', name: 'Diode', k: 1, polar: 1, id: 'dio', flipFirst: 1 }],
    onBurn: p => p.t === 'npn' ? (p.ib > .05 ? `The base got ${g(p.ib * 1000)} mA and the transistor burned out. Use a bigger base resistor.` : 'The diode is pointing the wrong way. It gave current a shortcut around the motor and the transistor burned out.') : null,
    goal: b => { const m = b.get('M'), d = b.slot('d'); if (d && d.t !== 'diode') return 'That spot is for the diode. It protects the transistor from the motor’s kick.'; if (d && Math.abs(d.i) > .05) return 'The diode is backwards. It gives the current a shortcut around the motor, so the motor barely turns. Tap it, then Flip.'; if (!b.slot('rb')) return 'The base isn’t connected, so the transistor stays off.'; if (Math.abs(m.i) < .18) return `The motor only gets ${g(Math.abs(m.i) * 1000)} mA. The base current is too small, so use a smaller resistor.`; return !!d || 'It spins, but there’s no diode. The first time you switch off, the spike could kill the transistor.'; },
    hints: ['Base current needed is 200 mA ÷ 100 = 2 mA, at least.', 'The base resistor gets 5 − 0.7 = 4.3 V. Work out 4.3 ÷ R for each choice.', 'In normal running the diode must block. Its band goes to the + side.'],
    why: '4.3 V ÷ 1 kΩ = 4.3 mA, about double the minimum, so the transistor is fully on. The diode does nothing until switch-off, then gives the motor’s current a safe loop to die out in.',
    sol: { rb: 'resistor:1000', d: 'diode' }
  });
  add('attic', {
    kind: 'calc', trick: true, title: 'Is 120 V really 120 V?', scene: 'scope',
    learn: 'AC voltage swings up and down 60 times a second. “120 V” is the RMS value: the steady voltage that would give the same heating. The wave itself goes higher.', f: 'peak = RMS × √2',
    vars: [[120], [240], [24], [12]],
    make: ([v]) => ({ q: `A ${v} V AC supply is measured in RMS. What is the peak voltage?`, ans: v * Math.SQRT2, unit: 'V', tol: .012,
      sceneArgs: { fn: x => Math.sin(x * Math.PI * 4) * 1.414, lo: -1.8, hi: 1.8, cap: 'Two cycles, 33 milliseconds', marks: [{ y: 1, t: v + ' V RMS', c: '#9fd8ff' }, { y: 1.414, t: 'Peak ' + g(v * Math.SQRT2) + ' V', after: 1 }] },
      traps: [[v / Math.SQRT2, 'The peak must be higher than the RMS value. Multiply.'], [v, 'That’s RMS. The top of the wave is higher.'], [v * 2 * Math.SQRT2, 'That’s peak to peak, from bottom to top. Just the peak, please.']],
      work: `Peak = ${v} × 1.414 = ${g(v * Math.SQRT2)} V` }),
    hints: ['The √ key gives you √2, about 1.414.', 'Peak is bigger than RMS, so multiply.'],
    why: 'A wall outlet really reaches 170 V, both ways, 60 times a second. Parts connected to it must be rated for the peak, not the 120.'
  });
  add('attic', {
    kind: 'build', title: 'One-way street', surf: 'esd', size: [4, 3], slow: 1,
    learn: 'Phone chargers turn AC into DC with four diodes called a bridge rectifier. Whichever way the AC pushes, the diodes steer it so the load always sees the same direction.',
    q: 'Place four diodes so the LED lights on both halves of the AC cycle. It’s slowed down so you can watch.',
    parts: () => [P('gen', '0,1', '1,1', { id: 'src', v: 12, lab: '12 V AC', ls: 'b' }), ...W('0,0 1,0 2,0 3,0'), P('led', '3,0', '3,1', { id: 'D', col: 'green', lab: '', ls: 'l' }), P('resistor', '3,1', '3,2', { r: 470, lab: '470 Ω', ls: 'l' }), ...W('3,2 2,2 1,2 0,2')],
    slots: [S('a', '0,1', '0,0'), S('b', '1,1', '1,0'), S('c', '0,2', '0,1'), S('d', '1,2', '1,1')],
    tray: [{ t: 'diode', name: 'Diode', k: 4, polar: 1, flipFirst: 1 }],
    goal: b => {
      const r = [1, -1].map(s => b.run(null, { scale: s }));
      if (r.some(q => Math.abs(q.get('src').i) > 1)) return 'Two diodes make a straight path across the supply on one half of the cycle. That’s a short circuit.';
      const on = r.map(q => q.get('D').i > .005); return on[0] && on[1] ? true : on[0] || on[1] ? 'It lights on only half of the cycle. Follow the current on the dark half to see where it’s blocked.' : 'The LED never lights. Current has to reach the top rail and return from the bottom one.';
    },
    hints: ['The top rail should only ever receive current. The bottom rail should only give it back.', 'All four diodes point the same way: up, toward the top rail. Tap one, then Flip.'],
    why: 'On each half, one upper and one lower diode carry current while the other two block. The load sees pulses in one direction, and a capacitor smooths them into steady DC.',
    sol: { a: 'diode', b: 'diode', c: 'diode', d: 'diode' }
  });
  add('attic', {
    kind: 'logic', title: 'Burglar alarm',
    learn: 'Logic gates make decisions with transistors. AND needs both inputs on. OR needs at least one. XOR needs exactly one. NAND and NOR are AND and OR reversed.',
    q: 'The siren should sound when the alarm is armed AND the door OR the window is open. Choose both gates.',
    inputs: ['Door', 'Window', 'Armed'], want: (d, w, a) => (d || w) && a ? 1 : 0, sol: ['OR', 'AND'],
    hints: ['Gate 1 looks at the door and window. Which word joined them in the question?', 'XOR nearly works for gate 1, but it fails when both are open.'],
    why: 'Two gates, eight input combinations, one right answer. Using XOR is the classic trap: open the door and the window together and the siren goes quiet.'
  });
  add('attic', {
    kind: 'calc', title: 'Make it louder', scene: 'opamp',
    learn: 'An op-amp boosts tiny signals. In this non-inverting setup, two resistors set the gain exactly.', f: 'gain = 1 + Rf ÷ Rg',
    vars: [[47000, 1000, 20], [99000, 1000, 5], [10000, 2000, 150], [22000, 1000, 40]],
    make: ([f, r, m]) => { const k = 1 + f / r, o = k * m; return { q: `A microphone gives ${m} mV. Rf is ${F(f, 'Ω')} and Rg is ${F(r, 'Ω')}. What is the output, in millivolts?`, ans: o, unit: 'mV', tol: .008, sceneArgs: { rf: f, rg: r, vin: m + ' mV', out: F(o / 1000, 'V') },
      traps: [[f / r * m, 'Close. You left out the 1 in the gain formula.'], [k, 'That’s the gain. Multiply it by the input.'], [o / 1000, 'That’s in volts. The question asks for millivolts.']],
      work: `Gain = 1 + ${f} ÷ ${r} = ${g(k)}<br>Out = ${m} mV × ${g(k)} = ${g(o)} mV` }; },
    hints: ['Divide Rf by Rg, then add 1.', 'Multiply the gain by the input.'],
    why: 'The op-amp does whatever it takes to keep its two inputs equal. The resistors feed back a fraction of the output, so the output has to rise until that fraction matches the input.'
  });
  add('attic', {
    kind: 'calc', title: 'Filter the hiss', scene: 'scope',
    learn: 'A resistor and capacitor make a low-pass filter: bass gets through, treble fades. The cutoff is where the signal falls to 71%.', f: 'f = 1 ÷ (2 × π × R × C)',
    vars: [[1600, 100], [10000, 10], [3300, 47], [1000, 220]],
    make: ([r, n]) => { const f = 1 / (2 * Math.PI * r * n * 1e-9); return { q: `R is ${F(r, 'Ω')} and C is ${n} nF. What is the cutoff frequency, in hertz?`, ans: f, unit: 'Hz',
      sceneArgs: { fn: x => 1 / Math.sqrt(1 + Math.pow(10, (x - .5) * 6)), lo: -.05, hi: 1.15, cap: 'Output level as frequency rises', marks: [{ y: .707, t: '71%' }, { x: .5, t: g(f) + ' Hz', after: 1 }] },
      traps: [[1 / (r * n * 1e-9), 'You left out 2π. That formula gives radians per second.'], [f / 1000, 'That’s kilohertz. The question asks for hertz.'], [r * n * 1e-9, 'That’s the time constant. Multiply it by 2π, then divide 1 by the result.'], [f * 1e-9, 'Nano means a billionth. Divide nF by 1,000,000,000.']],
      work: `R × C = ${r} × ${n} ÷ 1,000,000,000 = ${g(r * n * 1e-9 * 1e6)} µs<br>f = 1 ÷ (2π × ${g(r * n * 1e-9 * 1e6)} µs) = ${g(f)} Hz` }; },
    hints: [(v) => `C = ${v[1]} ÷ 1,000,000,000 farads.`, (v) => `On the keypad: 1000000000 ÷ (2 × π × ${v[0]} × ${v[1]})`],
    why: 'A capacitor passes fast changes more easily than slow ones, so here it drains treble to ground. Swap the two parts and you get the opposite, a high-pass filter.'
  });

  /* ================= SERVICE PANEL ================= */
  add('panel', {
    kind: 'predict', trick: true, title: 'Two hots', surf: 'wall', ac: 1, size: [4, 3], pre: 1,
    learn: 'US homes get two hot wires and a neutral from the street. Each hot measures 120 V to neutral.',
    q: 'What will the big meter read between the two hots?',
    parts: () => [P('mains', '0,1', '0,0', { v: 120, lab: '' }), P('mains', '0,2', '0,1', { v: 120, lab: '', ref: '0,1' }), ...W('0,0 1,0 2,0 3,0', 'k'), ...W('0,2 1,2 2,2 3,2', 'r'), ...W('0,1 1,1', 'w'), P('volt', '1,0', '1,1', { r: 1e8, show: 'v', ca: 'k', cb: 'w' }), P('volt', '1,1', '1,2', { r: 1e8, show: 'v', ca: 'w', cb: 'r' }), P('volt', '3,0', '3,2', { id: 'M', r: 1e8, show: 'v', hide: 1, ca: 'k', cb: 'r', ls: 'l' })],
    opts: [{ t: '0 V, they’re the same', say: 'That’s true of two wires on the same leg. These two swing opposite ways.' }, { t: '120 V', say: 'That’s each one to neutral. Compare them to each other.' }, { t: '240 V', ok: 1 }, { t: '208 V', say: 'You’d get that in a building with three-phase power. Homes normally have split-phase.' }],
    why: 'The two hots come from opposite ends of the transformer. When one is at +120, the other is at −120, so the gap is 240 V. Ranges, dryers and EV chargers use both.'
  });
  add('panel', {
    kind: 'panel', mode: 'balance', title: 'Balance the panel',
    learn: 'The neutral carries only the difference between the two hot legs. If both draw the same, the neutral carries nothing.', f: 'neutral = leg 1 amps − leg 2 amps',
    q: 'Put every load on a leg so the neutral carries 0 A.',
    items: [['heater', 'Heater', 1440], ['microwave', 'Microwave', 1080], ['washer', 'Washer', 840], ['fridge', 'Fridge', 600], ['tv', 'TV', 360], ['lights', 'Lights', 240]],
    bins: ['Leg 1', 'Leg 2'], sol: [0, 1, 0, 1, 1, 1],
    hints: ['Divide each by 120 to get amps: 12, 9, 7, 5, 3, 2.', 'They add up to 38 A, so each leg needs 19.'],
    why: 'The legs swing opposite ways, so their neutral currents cancel. Electricians spread big loads across both legs to keep wires and the transformer from working harder than needed.'
  });
  add('panel', {
    kind: 'predict', trick: true, title: 'The lost neutral', surf: 'wall', ac: 1, size: [4, 3], pre: 1,
    learn: 'A lamp is on one leg and a 1,200 W heater on the other. Both work. Then the neutral wire from the street corrodes and breaks.',
    q: 'What happens to the lamp?',
    parts: () => [P('mains', '0,1', '0,0', { v: 120, lab: '' }), P('mains', '0,2', '0,1', { v: 120, lab: '', ref: '0,1' }), ...W('0,0 1,0 1.5,0 3,0', 'k'), ...W('0,2 1,2 1.5,2 3,2', 'r'), P('splice', '0,1', '1,1', { id: 'N', c: 'w', lab: 'Neutral', ls: 't' }), ...W('1,1 1.5,1 3,1', 'w'), P('bulb', '1.5,0', '1.5,1', { id: 'lamp', r: 240, w: 60, lab: '60 W', ca: 'k', cb: 'w', ls: 'l' }), P('load', '1.5,1', '1.5,2', { id: 'H', r: 12, icon: 'heater', lab: '1,200 W', ca: 'w', cb: 'r', ls: 'l' }), P('volt', '3,0', '3,1', { r: 1e8, show: 'v', ca: 'k', cb: 'w' }), P('volt', '3,1', '3,2', { r: 1e8, show: 'v', ca: 'w', cb: 'r' })],
    reveal: b => { b.get('N').bad = 'open'; }, slowBurn: 1800,
    opts: [{ t: 'It goes out', say: 'The neutral is cut, but follow the path from one hot, through the lamp, through the heater, to the other hot.' }, { t: 'Nothing changes', say: 'The neutral was fixing the middle at 0 V. Now nothing holds it there.' }, { t: 'It dims', say: 'The lamp and heater are now in series across 240 V. Which has more resistance, and so takes more of the voltage?' }, { t: 'It gets far too bright and burns out', ok: 1 }],
    why: 'Lamp (240 Ω) and heater (12 Ω) end up in series across 240 V. The lamp takes 240 × 240 ÷ 252 = 229 V. Lights that flare while others dim are a warning sign: call the power company or an electrician right away.'
  });
  add('panel', {
    kind: 'calc', title: 'The long run', surf: 'wall', ac: 1, size: [4, 3],
    learn: 'Wire has resistance too. On a long run, some voltage is lost before it reaches the load. Current goes out and comes back, so count both wires.', f: 'drop = I × (ohms per ft) × 2 × distance',
    vars: [[100, 15, 1.9, '12 AWG'], [150, 12, 1.9, '12 AWG'], [200, 10, 1.2, '10 AWG'], [80, 12, 3.1, '14 AWG']],
    make: ([d, i, k, w]) => { const r = k / 1000 * d, v = 2 * r * i, L = (120 - v) / i; return { q: `A shed is ${d} ft away on ${w} copper, about ${k} Ω per 1,000 ft. It draws ${i} A. How many volts are lost in the wire?`, ans: v, unit: 'V',
      parts: [P('mains', '0,2', '0,0', { v: 120, lab: '120 V' }), ...W('0,0 1,0', 'k'), P('resistor', '1,0', '2,0', { r, lab: g(r) + ' Ω of wire', c: 'k' }), ...W('2,0 3,0', 'k'), P('load', '3,0', '3,2', { r: L, icon: 'heater', lab: i + ' A', ca: 'k', cb: 'w', ls: 'l' }), ...W('3,2 2,2', 'w'), P('resistor', '2,2', '1,2', { r, lab: g(r) + ' Ω of wire', c: 'w' }), ...W('1,2 0,2', 'w')],
      traps: [[v / 2, 'You counted one wire. Current has to come back too, so double it.'], [120 - v, 'That’s what’s left at the shed. The question asks what’s lost.'], [v * 1000, 'The resistance is per 1,000 ft. Divide by 1,000.']],
      work: `Wire length = 2 × ${d} = ${2 * d} ft<br>R = ${k} × ${2 * d} ÷ 1,000 = ${g(2 * r)} Ω<br>Drop = ${i} × ${g(2 * r)} = ${g(v)} V, or ${g(v / 1.2)}% of 120 V` }; },
    hints: ['Total wire is twice the distance.', 'Find the wire’s resistance, then use V = I × R.'],
    why: 'A common target is 3% or less, which is 3.6 V here. For longer runs you go up a wire size, even though the breaker stays the same.'
  });
  add('panel', {
    kind: 'fault', trick: true, title: 'Dead lamp, live neutral', surf: 'wall', ac: 1, size: [4, 3],
    learn: 'This lamp is dead, the breaker is on and the switch is closed. Measure from the bottom-left point, which is the panel’s neutral at 0 V.',
    q: 'Work along the circuit with the meter and find the bad part. Hint: white doesn’t always mean safe.',
    parts: R => { const k = ['N1', 'N2', 'sw', 'N1', 'N2'][R(5)], f = id => id === k ? { bad: 'open' } : {}; return [P('mains', '0,2', '0,0', { id: 'src', v: 120, lab: '120 V' }), P('breaker', '0,0', '1,0', { id: 'br', a: 15, c: 'k', lab: '15 A', ls: 't' }), P('switch', '1,0', '2,0', Object.assign({ id: 'sw', on: true, lock: 1, c: 'k' }, f('sw'))), ...W('2,0 3,0', 'k'), P('bulb', '3,0', '3,2', { id: 'lamp', r: 240, w: 60, lab: '', ca: 'k', cb: 'w' }), P('splice', '3,2', '2,2', Object.assign({ id: 'N1', c: 'w', lab: 'Splice 1' }, f('N1'))), P('splice', '2,2', '1,2', Object.assign({ id: 'N2', c: 'w', lab: 'Splice 2' }, f('N2'))), ...W('1,2 0,2', 'w')]; },
    suspects: ['br', 'sw', 'lamp', 'N1', 'N2'],
    hints: ['Keep black on the panel neutral. Move red along the circuit and watch for where 120 V turns into 0 V.', 'If both sides of the lamp read 120 V, the break is on the white side.'],
    why: 'With an open neutral, the hot feeds through the lamp and the white wire sits at 120 V, looking for a way home. The lamp is dead but the wire can still shock you. That’s why you test every wire, white ones too.'
  });
  add('panel', {
    kind: 'calc', title: 'Charge the car', surf: 'wall', ac: 1, size: [4, 3],
    learn: 'An EV charger runs at full load for hours. For loads that run 3 hours or more, US code adds a safety margin of 25% to the breaker size.', f: 'breaker = continuous amps × 1.25',
    vars: [[11520], [7680], [9600], [5760]],
    make: ([w]) => { const i = w / 240, b = i * 1.25; return { q: `The charger uses ${(w / 1000)} kW at 240 V. What size breaker does it need, in amps?`, ans: b, unit: 'A',
      parts: [P('mains', '0,1', '0,0', { v: 120, lab: '' }), P('mains', '0,2', '0,1', { v: 120, lab: '', ref: '0,1' }), P('breaker', '0,0', '1,0', { a: b, c: 'k', lab: '? A', ls: 't' }), ...W('1,0 2,0 3,0', 'k'), P('load', '3,0', '3,2', { r: 57600 / w, icon: 'ev', lab: w / 1000 + ' kW', ca: 'k', cb: 'r', ls: 'l' }), ...W('3,2 2,2 1,2', 'r'), P('breaker', '1,2', '0,2', { a: b, c: 'r', lab: '? A', ls: 'b' })],
      traps: [[i, 'That’s the running current. It’s a continuous load, so add 25%.'], [w / 120, 'The charger uses both hots, so divide by 240, not 120.'], [w / 120 * 1.25, 'Use 240 V. The charger connects to both hots.'], [i * .8, 'Wrong direction. The breaker must be bigger than the load.']],
      work: `I = ${w.toLocaleString()} ÷ 240 = ${g(i)} A<br>Breaker = ${g(i)} × 1.25 = ${g(b)} A` }; },
    hints: ['Watts ÷ 240 gives the running amps.', 'Then multiply by 1.25.'],
    why: 'Breakers and terminals warm up over hours of steady load, and the margin keeps them cool. Turn it around and it’s the 80% rule: a breaker should carry at most 80% of its rating continuously.'
  });
  add('panel', {
    kind: 'calc', title: 'Power factor', surf: 'wall', ac: 1, size: [4, 3],
    learn: 'In motors, current lags behind voltage, so some of it sloshes back and forth without doing work. Power factor (PF) is the share that does.', f: 'P = V × I × PF',
    vars: [[240, 15, .85], [240, 20, .8], [240, 12, .9], [240, 25, .88]],
    make: ([v, i, f]) => ({ q: `An air conditioner draws ${i} A at ${v} V with a power factor of ${f}. How many watts of real power does it use?`, ans: v * i * f, unit: 'W',
      parts: [P('mains', '0,1', '0,0', { v: 120, lab: '' }), P('mains', '0,2', '0,1', { v: 120, lab: '', ref: '0,1' }), ...W('0,0 1,0', 'k'), P('breaker', '1,0', '2,0', { a: 40, c: 'k' }), ...W('2,0 3,0', 'k'), P('load', '3,0', '3,2', { r: v / i, icon: 'ac', lab: i + ' A, PF ' + f, ca: 'k', cb: 'r', ls: 'l', noW: 1 }), ...W('3,2 2,2', 'r'), P('breaker', '2,2', '1,2', { a: 40, c: 'r' }), ...W('1,2 0,2', 'r')],
      traps: [[v * i, 'That’s apparent power, in volt-amps. Multiply by the power factor.'], [v * i / f, 'Real power is smaller than volts × amps. Multiply by PF instead of dividing.']],
      work: `Apparent = ${v} × ${i} = ${v * i} VA<br>Real = ${v * i} × ${f} = ${g(v * i * f)} W` }),
    hints: ['Volts × amps gives volt-amps.', 'Multiply by the power factor to get watts.'],
    why: 'The wires and breaker still have to carry all the amps, even the ones doing no work. That’s why factories add capacitors to bring the power factor closer to 1.'
  });
  add('panel', {
    kind: 'calc', trick: true, title: 'Storm night', surf: 'wall', ac: 1, size: [4, 3], final: 1,
    learn: 'The whole street is out and you have a generator. Motors need extra power for a moment when they start. They rarely start at the same instant, so plan for everything running plus the one biggest extra.', f: 'size = all running watts + largest (starting − running)',
    vars: [[['fridge', 'Fridge', 150, 1200], ['pump', 'Sump pump', 800, 2000], ['ac', 'Furnace fan', 600, 1400]], [['fridge', 'Fridge', 200, 1300], ['pump', 'Well pump', 1000, 2100], ['ac', 'Furnace fan', 500, 1500]]],
    make: a => { const run = a.reduce((s, x) => s + x[2], 0), ex = a.map(x => x[3] - x[2]), m = Math.max(...ex), all = a.reduce((s, x) => s + x[3], 0), best = a[ex.indexOf(m)]; return {
      q: a.map(x => `${x[1]}: ${x[2]} W running, ${x[3]} W starting.`).join(' ') + ' What is the smallest generator, in watts?', ans: run + m, unit: 'W', tol: .004,
      parts: [P('mains', '0,2', '0,0', { v: 120, lab: 'Generator', ls: 'b' }), ...W('0,0 1,0 2,0 3,0', 'k'), ...a.map((x, k) => P('load', `${k + 1},0`, `${k + 1},2`, { r: 14400 / x[2], icon: x[0], lab: x[1], ca: 'k', cb: 'w', ls: 'b' })), ...W('3,2 2,2 1,2 0,2', 'w')],
      traps: [[all, 'That assumes all three start at the same instant, so you’d overpay. Add only the largest extra.'], [run, 'That runs them, but the first motor to start would stall it.'], [run + Math.max(...a.map(x => x[3])), 'You counted one appliance’s running watts twice. Add only its extra: starting minus running.']],
      work: `Running = ${a.map(x => x[2]).join(' + ')} = ${run} W<br>Extras = ${ex.join(', ')} W. Largest: ${best[1].toLowerCase()}, ${m} W<br>Size = ${run} + ${m} = ${run + m} W` }; },
    hints: ['Add up all the running watts.', 'For each, find starting minus running. Add only the biggest.'],
    why: 'The street is lit. One last safety point: run a generator outdoors, well away from windows, and connect it through a transfer switch. Feeding it into an outlet can electrocute a line worker.'
  });

  const GUIDE = [
    [{ t: 'battery' }, 'Battery', 'Pushes current out of plus and back into minus. Cells in series add voltage. Cells in parallel add run time.', 'Never join plus straight to minus.'],
    [{ t: 'bulb' }, 'Bulb', 'A thin wire that glows when hot. Brightness depends on power, volts × amps.', 'Its resistance is about ten times higher hot than cold. This game keeps it fixed.'],
    [{ t: 'switch', on: false }, 'Switch', 'A gap you can close. Open, it has the full voltage across it and no current.', 'In a house it always goes in the hot wire.'],
    [{ t: 'resistor', r: 4700 }, 'Resistor', 'Limits current and divides voltage. The colored bands give its value.', 'Check its power rating: P = I² × R.'],
    [{ t: 'led', col: 'red' }, 'LED', 'Makes light when current flows in the direction of the arrow. Red drops about 2 V, blue and white about 3 V.', 'Always needs a resistor or a driver.'],
    [{ t: 'diode' }, 'Diode', 'A one-way valve for current. Silicon types drop about 0.7 V. The band marks the minus side.', 'Backwards, it blocks, up to its rated voltage.'],
    [{ t: 'cap' }, 'Capacitor', 'Stores charge. Blocks steady DC, passes changes. Smooths, filters and times.', 'Can stay charged after power-off. Many have a marked minus side.'],
    [{ t: 'npn' }, 'Transistor', 'A small base current controls a much larger collector current. The basis of every chip.', 'The base needs its own resistor.'],
    [{ t: 'motor' }, 'Motor', 'Turns current into motion. Draws several times its running current at start-up.', 'Kicks back a voltage spike when switched off.'],
    [{ t: 'fuse' }, 'Fuse', 'A thin wire that melts when current is too high. Works once.', 'Replace with the same rating, never higher.'],
    [{ t: 'breaker' }, 'Breaker', 'A switch that opens itself on overload. Protects the wire in the wall, not you.', '15 A with 14 AWG, 20 A with 12 AWG, 30 A with 10 AWG copper.'],
    [{ t: 'volt' }, 'Voltmeter', 'Compares two points, so it connects across a part. Very high resistance.', 'With no current, a good part reads 0 V. The break is where the full voltage shows up.'],
    [{ t: 'ammeter' }, 'Ammeter', 'Counts current, so it goes in the loop. Very low resistance.', 'Put it across a battery and it’s a short circuit.'],
    [{ t: 'splice' }, 'Wire nut', 'Joins wires inside an electrical box.', 'Tug each wire after twisting. Loose joints get hot.']
  ];
  const FORM = [['Ohm’s law', 'V = I × R'], ['Power', 'P = V × I = I² × R = V² ÷ R'], ['Energy', 'kWh = kW × hours'], ['Series resistors', 'R = R₁ + R₂ + …'], ['Two in parallel', 'R = R₁ × R₂ ÷ (R₁ + R₂)'], ['Voltage divider', 'Vout = V × R₂ ÷ (R₁ + R₂)'], ['LED resistor', 'R = (V − V of LED) ÷ I'], ['Time constant', 'τ = R × C'], ['AC peak', 'peak = RMS × √2'], ['RC cutoff', 'f = 1 ÷ (2π × R × C)'], ['Real power', 'P = V × I × PF'], ['M, mega', '× 1,000,000'], ['k, kilo', '× 1,000'], ['m, milli', '÷ 1,000'], ['µ, micro', '÷ 1,000,000'], ['n, nano', '÷ 1,000,000,000']];
  const BENCH = [{ t: 'wire', name: 'Wire' }, { t: 'battery', v: 9, name: '9 V battery', polar: 1 }, { t: 'bulb', r: 90, w: .9, name: 'Bulb 90 Ω' }, { t: 'switch', on: false, name: 'Switch' }, { t: 'resistor', r: 100, name: '100 Ω', lab: '100 Ω' }, { t: 'resistor', r: 470, name: '470 Ω', lab: '470 Ω' }, { t: 'resistor', r: 4700, name: '4.7 kΩ', lab: '4.7 kΩ' }, { t: 'led', col: 'red', name: 'Red LED', polar: 1 }, { t: 'led', col: 'green', vf: 2.1, name: 'Green LED', polar: 1 }, { t: 'led', col: 'blue', vf: 3.1, name: 'Blue LED', polar: 1 }, { t: 'motor', r: 60, name: 'Motor' }, { t: 'cap', c: .01, name: 'Capacitor' }, { t: 'diode', name: 'Diode', polar: 1 }, { t: 'fuse', a: .5, name: 'Fuse 0.5 A', lab: '0.5 A' }, { t: 'ammeter', show: 'i', name: 'Ammeter' }, { t: 'volt', r: 1e8, show: 'v', name: 'Voltmeter' }];
  window.GAME = { ROOMS, L, GUIDE, FORM, BENCH };
})();
