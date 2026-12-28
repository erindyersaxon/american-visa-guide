// Copy credit buttons on /data/2026-review. They are hidden in the page and
// shown here, so a reader without JavaScript never sees a button that does nothing.
(function () {
  'use strict';

  // The browser said no, or has no clipboard: show the credit, already selected.
  function showCredit(status, credit) {
    var text = document.createElement('span');
    text.textContent = credit;
    status.textContent = 'Copy this credit: ';
    status.appendChild(text);
    var range = document.createRange();
    range.selectNodeContents(text);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  document.querySelectorAll('.roundup-copy').forEach(function (button) {
    var status = button.parentElement.querySelector('.roundup-status');
    button.hidden = false;
    button.addEventListener('click', function () {
      var credit = button.dataset.credit;
      status.textContent = '';
      Promise.resolve()
        .then(function () { return navigator.clipboard.writeText(credit); })
        .then(function () { status.textContent = 'Credit copied'; }, function () { showCredit(status, credit); });
    });
  });
})();
