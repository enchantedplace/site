// Walks by request: each offer's button also picks that walk in the form below.
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('[data-choose]'), function (link) {
    link.addEventListener('click', function () {
      var radio = document.getElementById(link.getAttribute('data-choose'));
      if (radio) radio.checked = true;
    });
  });
})();
