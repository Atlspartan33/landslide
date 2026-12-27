/* Skill Run skills. The math is in rules.js under the same id. need: stars from the levels to unlock it. */
const SKILLS = [
  { id: 'paws', name: 'Strong Paws', need: 0, text: 'Every log pushes the mud back 40% further.', icon: 'M7 13c0-3 2-5 5-5s5 2 5 5-2 7-5 7-5-4-5-7M4.500 9.500a1.500 2 0 1 0 .1 0M9 5a1.500 2 0 1 0 .1 0M15 5a1.500 2 0 1 0 .1 0M19.500 9.500a1.500 2 0 1 0 .1 0' },
  { id: 'teeth', name: 'Sharp Teeth', need: 0, text: 'Words of 5 or more letters add 5 extra logs.', icon: 'M4 6c5-3 11-3 16 0M7.500 7v8.500a2 2 0 0 0 4.500 0V7M12 7v8.500a2 2 0 0 0 4.500 0V7' },
  { id: 'head', name: 'Head Start', need: 0, text: 'Every dam starts with 20 logs.', icon: 'M4 20h16M5 16h9M5 12h9M17 17V5M13.500 8.500 17 5l3.500 3.500' },
  { id: 'sticks', name: 'Small Sticks', need: 0, text: '3-letter words add 3 extra logs.', icon: 'M5 19 14 5M10 20l5-9M15 20l5-7M12.500 7.500l4 .5' },
  { id: 'deep', name: 'Deep Freeze', need: 0, text: 'Blue letters freeze the mud 5 seconds longer.', icon: 'M12 3v18M4 7.500l16 9M20 7.500l-16 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500' },
  { id: 'vowel', name: 'Vowel Wood', need: 0, text: 'A, E, I, O and U each add 1 more log.', icon: 'M5 19 10 6l5 13M6.800 14.500h6.400M19 8v7M15.500 11.500h7' },
  { id: 'nose', name: 'Good Nose', need: 0, text: 'Two more hints at every dam.', icon: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V16h7v-2.100A6 6 0 0 0 12 3z' },
  { id: 'slow', name: 'Heavy Mud', need: 15, text: 'All the mud moves 20% slower.', icon: 'M4 7c3-3 5 3 8 0s5 3 8 0M4 12c3-3 5 3 8 0s5 3 8 0M12 15v6M9 18.500 12 21l3-2.500' },
  { id: 'gold', name: 'Gold Finder', need: 40, text: 'One more gold letter on every board.', icon: 'M12 3l2.700 5.700 6.200.8-4.600 4.300 1.200 6.200L12 17l-5.500 3 1.200-6.200L3.100 9.500l6.200-.8z' },
  { id: 'wide', name: 'Wide Tail', need: 65, text: 'Letters also push back the mud next door, almost half as far.', icon: 'M12 5v14M8 9l-5 3 5 3M16 9l5 3-5 3' },
  { id: 'chill', name: 'Cold Snap', need: 95, text: 'A word worth 15 or more freezes the mud for 4 seconds.', icon: 'M12 3v10M7.700 5.500l8.600 5M16.300 5.500l-8.600 5M5 17h14M8 21h8' },
  { id: 'wind', name: 'Second Wind', need: 130, text: 'Once at every dam, mud that would get through jumps back up.', icon: 'M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500M12 16V9M9 11.500 12 8.500l3 3' }
];
if (typeof module === 'object') module.exports = { SKILLS };
