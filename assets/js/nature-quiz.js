// Nature connectedness quiz.
// Statements and weighted points: Nature Connection Index, Table 2 in
// Richardson et al. (2019), https://doi.org/10.3390/su11123250 (CC BY 4.0).
// Everything happens in the page: answers and scores are never stored or sent.
(function () {
  var form = document.querySelector('[data-nature-quiz]');
  if (!form) return;

  // One row per statement; columns are ratings 1 (completely disagree) to 7 (completely agree).
  var POINTS = [
    [0, 1, 2, 3, 5, 9, 15],
    [0, 0, 1, 2, 4, 6, 10],
    [0, 1, 2, 3, 6, 10, 16],
    [0, 1, 2, 3, 6, 11, 19],
    [0, 1, 2, 3, 6, 10, 17],
    [0, 1, 2, 4, 7, 13, 23]
  ];
  var AVERAGE = 61; // 3,568 adults in England, same paper (mean 61.16)
  var CLOSE = 3;    // within this many points reads as "close to" the average

  // One small practice per statement, in the same order.
  var INVITATIONS = [
    'Find one small, beautiful thing near your door. Stay with it for three slow breaths.',
    'Choose one living thing you pass each day. Notice what it needs, and offer one small act of care.',
    'Step outside and wait for one thing that lifts you, however small. Tell someone about it.',
    'Give ten minutes this week to one place outdoors. Next week, go back to the same place.',
    'Look closely at one leaf, until it shows you something you had not seen before.',
    'Stand beside a tree and breathe slowly. Notice the air moving between you.'
  ];

  var steps = Array.prototype.slice.call(form.querySelectorAll('[data-step]'));
  var back = form.querySelector('[data-back]');
  var next = form.querySelector('[data-next]');
  var message = form.querySelector('[data-message]');
  var result = document.querySelector('[data-result]');
  var current = 0;

  function find(name) { return result.querySelector('[data-' + name + ']'); }

  function show(index, moveFocus) {
    current = index;
    steps.forEach(function (step, i) { step.hidden = i !== index; });
    back.hidden = index === 0;
    next.textContent = index === steps.length - 1 ? 'See my result' : 'Next';
    message.textContent = '';
    if (moveFocus) steps[index].querySelector('legend').focus();
  }

  function ratings() {
    return steps.map(function (step) {
      var picked = step.querySelector('input:checked');
      return picked ? Number(picked.value) : null;
    });
  }

  function compare(score) {
    var gap = score - AVERAGE;
    var place = Math.abs(gap) <= CLOSE ? 'close to' : gap > 0 ? 'above' : 'below';
    return 'That is ' + place + ' the average of ' + AVERAGE + ', from a study of 3,568 adults in England.';
  }

  function showResult() {
    var answers = ratings();
    var score = answers.reduce(function (sum, rating, i) { return sum + POINTS[i][rating - 1]; }, 0);
    var lowest = Math.min.apply(null, answers);
    var highest = Math.max.apply(null, answers);
    var pick = answers.lastIndexOf(lowest);
    var statement = steps[pick].querySelector('[data-statement]').textContent.replace(/\.$/, '');

    find('score').textContent = score;
    find('light').style.left = score + '%';
    find('compare').textContent = compare(score);
    find('invite-lead').textContent = lowest === highest
      ? 'Here is one small practice for this week.'
      : 'Of the six, “' + statement + '” drew one of your quieter answers. Here is one small way in.';
    find('invite').textContent = INVITATIONS[pick];

    form.hidden = true;
    result.hidden = false;
    find('result-title').focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (ratings()[current] === null) {
      message.textContent = 'Choose the answer that feels closest, then continue.';
      return;
    }
    if (current < steps.length - 1) show(current + 1, true);
    else showResult();
  });

  form.addEventListener('change', function () { message.textContent = ''; });
  back.addEventListener('click', function () { show(current - 1, true); });
  find('again').addEventListener('click', function () {
    form.reset();
    result.hidden = true;
    form.hidden = false;
    show(0, true);
  });

  form.reset(); // some browsers restore old answers on reload
  form.hidden = false;
  show(0, false);
})();
