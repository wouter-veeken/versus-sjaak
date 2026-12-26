// Scorebord op deze telefoon. Per naam telt alleen de beste score.
const Scores = (() => {
  const KEY = 'vs_scores', same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  let list = [];
  try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
  return {
    all: () => list,
    // Geeft de regel van deze speler terug, met zijn of haar beste score
    save(name, score) {
      let e = list.find(x => same(x.name, name));
      if (!e) list.push(e = { name, score });
      else e.score = Math.max(e.score, score);
      e.at = Date.now();
      list.sort((a, b) => b.score - a.score);
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
      return e;
    }
  };
})();
