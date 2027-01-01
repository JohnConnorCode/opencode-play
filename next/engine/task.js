/* One question of a game, from his first try to the end: the same rule everywhere about misses, help, the thirds of the star and what is written down.
   const t = new Task(app, { game: "coaster", skill: "ear", item: "cat hat" });
   t.miss()   he chose something else. Gives back how many times by now: after 1 everything stays there, he hears what he needs, slowly, and tries again; after 2 the app shows the right one, and he still does it himself.
   t.hit()    he did it. True when a third of the star is his: at the first or the second go. After more help the show is the same, but the third waits for the next question. So trying everything brings nothing, and nothing is ever taken away.
   most: 3   where one question has several steps, a word of three letters: one slip more is allowed, and the first one is not written down.
   t.give()   he was shown the answer because he did nothing: it is written down as helped, and the third is his all the same. Whoever waits for the hand every time still gets to the end; only trying things out does not pay.
   Fast taps here and there, where there is one thing to choose, are no answer: the show is the same, but nothing is written down and no third is his. (Letters and crates he does tap one after the other.)
   t.pick()   he has chosen: whether that was such a fast tap is settled here, where some time goes by before hit() or miss(). What he touches while he is shown the answer does not count.
   const end = idle(app, (n) => …, { after: 8, off: () => busy })   each time he has touched nothing for so long: the task once more, in other words or with a little movement; n counts up until he touches something. */
export class Task {
  constructor(app, { game, skill, item, most = 2 }) { Object.assign(this, { app, what: { game, skill, item }, most, misses: 0, given: false }); }
  get wild() { return this.fast ?? (!/spell|count/.test(this.what.skill) && !!this.app.touch?.wild); }
  pick() { this.fast = undefined; this.fast = this.wild; }
  miss() { const n = ++this.misses; if (n > this.most - 2 && n <= this.most && !this.wild) this.app.keep.tried({ ...this.what, right: false }); return n; }
  give() { this.given = true; }
  hit() { if (this.wild) return false; this.app.keep.tried({ ...this.what, right: true, helped: this.given || this.misses > 0 }); return this.misses < this.most; }
}
export function idle(app, f, { after = 8, off } = {}) {
  const { stage, touch } = app; let n = 0, from = stage.time, seen = touch.last;
  const step = (dt, time) => { if (touch.last !== seen) { seen = touch.last; n = 0; from = time; } if (touch.held || off?.()) from = time; if (time - from > after) { from = time; f(++n); } };
  stage.steps.add(step); return () => stage.steps.delete(step);
}
