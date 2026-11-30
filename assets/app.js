// The brief's Listen button: the phone reads it aloud (no audio files, nothing sent anywhere).
(function () {
  var synth = window.speechSynthesis;
  document.querySelectorAll(".listen").forEach(function (b) {
    if (!synth || !window.SpeechSynthesisUtterance) { b.hidden = true; return; }
    b.addEventListener("click", function () {
      if (synth.speaking) { synth.cancel(); b.textContent = "Listen"; return; }
      var u = new SpeechSynthesisUtterance(b.dataset.say || "");
      u.rate = 1.02; u.onend = function () { b.textContent = "Listen"; };
      synth.speak(u); b.textContent = "Stop";
    });
  });
})();
