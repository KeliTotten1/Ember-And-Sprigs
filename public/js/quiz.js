// "Find Your Scent" quiz. Each answer adds points to one or more scents
// (by the scent `id` in store.config.js). Highest score wins.
import config from "../store.config.js";
import { scentCard, wireCards } from "./products.js";

const QUESTIONS = [
  {
    q: "Pick your perfect cozy evening",
    options: [
      { emoji: "📚", text: "Curled up with a book and a blanket", points: { "sweater-weather": 2, "spiced-apple-pie": 1 } },
      { emoji: "🥂", text: "A lively holiday get-together with friends", points: { "winter-bourbon-wassail": 2, "gingerbread-kisses": 1 } },
      { emoji: "🎄", text: "Decorating the tree with carols playing", points: { "christmas-tree-farm": 2, "gingerbread-kisses": 1 } },
      { emoji: "🥧", text: "Baking something sweet from scratch", points: { "spiced-apple-pie": 2, "gingerbread-kisses": 1 } },
    ],
  },
  {
    q: "What's in your mug?",
    options: [
      { emoji: "☕", text: "Hot cocoa piled with marshmallows", points: { "gingerbread-kisses": 2, "sweater-weather": 1 } },
      { emoji: "🍎", text: "Warm mulled cider", points: { "spiced-apple-pie": 2, "winter-bourbon-wassail": 1 } },
      { emoji: "🥃", text: "Something a little spirited", points: { "winter-bourbon-wassail": 2 } },
      { emoji: "🍵", text: "A calming herbal tea", points: { "winter-bourbon-wassail": 2, "christmas-tree-farm": 1 } },
    ],
  },
  {
    q: "Your dream winter getaway",
    options: [
      { emoji: "🏔️", text: "A snowy cabin deep in the pines", points: { "christmas-tree-farm": 2, "sweater-weather": 1 } },
      { emoji: "🏡", text: "Grandma's kitchen on a holiday morning", points: { "gingerbread-kisses": 2, "spiced-apple-pie": 1 } },
      { emoji: "🌟", text: "A twinkly Christmas market at night", points: { "winter-bourbon-wassail": 2, "gingerbread-kisses": 1 } },
      { emoji: "❄️", text: "A quiet morning watching fresh snow fall", points: { "christmas-tree-farm": 2, "sweater-weather": 1 } },
    ],
  },
  {
    q: "Which word feels most like home?",
    options: [
      { emoji: "🔥", text: "Warm", points: { "sweater-weather": 2, "spiced-apple-pie": 1 } },
      { emoji: "🌲", text: "Fresh", points: { "christmas-tree-farm": 2, "spiced-apple-pie": 1 } },
      { emoji: "🍪", text: "Sweet", points: { "gingerbread-kisses": 2, "spiced-apple-pie": 1 } },
      { emoji: "✨", text: "Festive", points: { "winter-bourbon-wassail": 2, "christmas-tree-farm": 1 } },
    ],
  },
];

const root = document.getElementById("quiz");
let step = 0;
let answers = [];

function scores() {
  const totals = Object.fromEntries(config.scents.map((s) => [s.id, 0]));
  answers.forEach((optIndex, qIndex) => {
    for (const [id, pts] of Object.entries(QUESTIONS[qIndex].options[optIndex].points)) {
      if (id in totals) totals[id] += pts;
    }
  });
  return totals;
}

function renderQuestion(focus = true) {
  const q = QUESTIONS[step];
  const pct = Math.round((step / QUESTIONS.length) * 100);
  root.innerHTML = `
    <div class="quiz-progress" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="${QUESTIONS.length}" aria-valuenow="${step}"><span style="width:${pct}%"></span></div>
    <p class="quiz-step-label">Question ${step + 1} of ${QUESTIONS.length}</p>
    <h2 tabindex="-1" id="quiz-q">${q.q}</h2>
    <div class="quiz-options">
      ${q.options.map((o, i) => `<button type="button" class="quiz-option" data-answer="${i}"><span>${o.text}</span></button>`).join("")}
    </div>
    ${step > 0 ? `<button type="button" class="quiz-back" data-back>← Back</button>` : ""}`;
  if (focus) root.querySelector("#quiz-q").focus({ preventScroll: true });
}

function renderResult() {
  const totals = scores();
  const winner = config.scents.reduce((best, s) => (totals[s.id] > totals[best.id] ? s : best), config.scents[0]);
  root.innerHTML = `
    <div class="quiz-progress" aria-hidden="true"><span style="width:100%"></span></div>
    <p class="quiz-step-label">Your perfect match</p>
    <h2 tabindex="-1" id="quiz-q">You're a ${winner.name} kind of home!</h2>
    <p class="lede">${winner.tagline} Pick a size and add it to your pot in one tap.</p>
    <div class="quiz-result-card">${scentCard(winner, { withId: false })}</div>
    <p style="margin-top:1.25rem"><button type="button" class="btn btn-secondary" data-restart>Retake the quiz</button>
    <a class="btn" href="/shop.html" style="color:var(--ember-ink)">See all scents</a></p>`;
  root.querySelector("#quiz-q").focus({ preventScroll: true });
}

root.addEventListener("click", (e) => {
  const a = e.target.closest("[data-answer]");
  if (a) {
    answers[step] = Number(a.dataset.answer);
    step += 1;
    return step < QUESTIONS.length ? renderQuestion() : renderResult();
  }
  if (e.target.closest("[data-back]")) { step -= 1; answers = answers.slice(0, step); return renderQuestion(); }
  if (e.target.closest("[data-restart]")) { step = 0; answers = []; return renderQuestion(); }
});
wireCards(root);
renderQuestion(false);
