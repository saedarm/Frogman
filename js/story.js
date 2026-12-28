// Every spoken line. After changing one, run tools/voices.py to record it again.
'use strict';
const C = 'Command', Y = 'You', O = 'The Overseer', RIB = [Y, 'Ribbit.'];
const SAY = {
  intro: [[C, 'Frogman, radio check. You sound congested.'], RIB, [C, 'Solid copy. Welcome to Cobaya. Those drones run on cobalt, and that tower charges every one of them.'], [C, 'Steal the three stockpiles feeding its shield. Then put your rocket in the tower.'], [C, 'We will start with the pier on your left. I will talk slowly.']],
  leap: [[C, 'Good. They cannot see you down there. Now get beside the pier and leap out.']],
  tongue: [[C, 'Nice hop. That little drone is blind. Look at it and use your tongue.']],
  take: [[C, 'Disgusting. Good work. Now walk into the blue stockpile.']],
  gear: [[C, 'You have cobalt. Spend it on a rocket or on yourself. There is never enough for both.']],
  sonar: [[C, 'Something is pinging down there. Stay still until the ring passes.']],
  backup: [[C, 'They called for backup. Break their line of sight and get lost.']],
  swing: [[C, 'See the yellow rings? Tongue one and swing. Jump lets go.']],
  down: [[[C, 'Frogman down. Fishing him out.']], [[C, 'We found you under a pelican. Try again.']], [[C, 'Medical says you are fine. Medical is a vet.']]],
  boss: [[C, 'Tower is down. Good work, Frogman.'], [C, 'Something big just took off from the palace. Is that wearing a muzzle?'], [O, 'I SEE YOU. I SEE EVERYONE. IT IS MY WHOLE JOB.'], [C, 'The bird is not the problem. Break its straps. It dodges rockets while it circles, so fire when it stops to scream. When it lands, use your tongue.']],
  end1: [[C, 'The bird is loose. The camera guy is in the harbor. He is still filming.'], RIB, [C, 'Say again? You found a badge on him?'], [C, 'Frogman, that is one of our badges. Do not talk to anyone. Get back in the water.']],
  carrier: [[C, 'About that badge. It was fake. Probably. Moving on.'], [C, 'This is the Ternura, a drone carrier. It means tenderness. Nobody on board is tender.'], [C, 'There is a folder on the bridge. Bring it back. Do not read it.'], RIB, [C, 'Right. You cannot read. Perfect.']],
  folder: [[C, 'You have the folder. Hold it up to your helmet camera.'], [C, 'It is a receipt. Four hundred drones, sold to President Cuy. Sold by...'], [C, 'By nobody. The page is smudged. Blow up the launch hatches. Wait for one to open, then fire.']],
  escape: [[C, 'The ship is coming apart. Your ride is at the front. You are not going to like your ride.'], RIB, [C, 'Yes, it is the bird. It owes you one.']],
  end2: [[O, 'THE FROG HAS THE RECEIPT. ASK YOUR BOSS WHO THE SALESMAN WAS.'], [C, 'He survived? Do not listen to him. He is wet and confused.'], [C, 'New orders, Frogman. Come home. Do not go to the factory.']],
  factory: [[C, 'Frogman, your beacon says you are at the factory.'], RIB, [C, 'That was an order, not a conversation.'], [C, 'Whatever you do, do not break the three coolant valves.']],
  valve: [[[C, 'That was a valve. I said valves were bad.']], [[C, 'Stop touching things.']], [[C, 'Okay. The core is open. I would like to talk about this.']]],
  truth: [[C, 'Fine. The truth. We built the drones. We sold the drones. The Overseer was our sales rep.'], [C, 'Then we sent you to break them, so Cuy would buy more. You were very good for business.'], RIB, [C, 'I know. But we made a newer you. It does not eat flies, and it does not ask questions.'], [C, 'It gets stuck when it lands. Forget I said that.']],
  core: [[C, 'That cost nine hundred million dollars.'], [C, 'Step away from the core, Frogman. Do not put a rocket in it.']],
  end3: [[C, 'Frogman. That was the whole program.'], RIB, [C, 'Solid copy.'], ['', 'Frogman retired with honors. He lives in a pond. The pond is classified.']],
};
