document.getElementById('search-form').addEventListener('submit', searchWord);

let currentAudio = null;

// intercept the form submit and kick off the search
function searchWord(e) {
    e.preventDefault();

    let word = document.getElementById('word-input').value.trim();

    // do nothing if the field is empty
    if (!word) return;

    getDefinition(word);
}

// fetch the word from the dictionary API
function getDefinition(word) {
    showLoader();
    setLoading(true);

    fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`)
        .then((res) => {
            // API sends back an error if the word doesn't exist
            if (!res.ok) throw new Error('Word not found');
            return res.json();
        })
        .then((data) => {
            // API returns an array, first entry is what we want
            displayResults(data[0]);
            setLoading(false);
        })
        .catch((err) => {
            showError(err.message);
            setLoading(false);
        });
}

// build and inject the results into #output
function displayResults(entry) {
    // find phonetic text and audio URL from the phonetics array
    let phoneticText = '';
    let audioUrl = '';

    entry.phonetics.forEach(function(ph) {
        if (ph.text && !phoneticText) phoneticText = ph.text;
        if (ph.audio && !audioUrl) audioUrl = ph.audio;
    });

    // store audio so the play button can use it
    currentAudio = audioUrl ? new Audio(audioUrl) : null;

    // word header - word, phonetic, and audio button
    let output = `
        <div class="word-header">
            <div>
                <div class="word-title">${entry.word}</div>
                <div class="phonetic">${phoneticText || 'No phonetic available'}</div>
            </div>
            ${currentAudio ? `<button class="audio-btn" onclick="playAudio()" aria-label="Play pronunciation">🔊</button>` : ''}
        </div>
    `;

    // loop through meanings - one card per part of speech
    entry.meanings.forEach(function(meaning) {
        output += `<div class="meaning-card">`;
        output += `<div class="part-of-speech">${meaning.partOfSpeech}</div>`;
        output += `<div class="section-label">Definitions</div>`;

        // show max 3 definitions
        meaning.definitions.slice(0, 3).forEach(function(def) {
            output += `
                <div class="definition-item">
                    ${def.definition}
                    ${def.example ? `<div class="example">"${def.example}"</div>` : ''}
                </div>
            `;
        });

        // collect synonyms from meaning level and definition level
        let synonyms = [...meaning.synonyms];

        meaning.definitions.forEach(function(def) {
            if (def.synonyms && def.synonyms.length > 0) {
                synonyms = synonyms.concat(def.synonyms);
            }
        });

        // remove duplicates and cap at 10
        synonyms = [...new Set(synonyms)].slice(0, 10);

        if (synonyms.length > 0) {
            output += `<div class="synonyms-wrap">`;
            output += `<div class="section-label" style="margin-bottom: 0.5rem;">Synonyms</div>`;

            synonyms.forEach(function(syn) {
                output += `<span class="synonym-tag" onclick="searchSynonym('${syn}')">${syn}</span>`;
            });

            output += `</div>`;
        }

        output += `</div>`; // close meaning-card
    });

    // source link at the bottom
    if (entry.sourceUrls && entry.sourceUrls.length > 0) {
        output += `
            <div class="source-card">
                Source: <a href="${entry.sourceUrls[0]}" target="_blank">${entry.sourceUrls[0]}</a>
            </div>
        `;
    }

    document.getElementById('output').innerHTML = output;
}

// play the pronunciation clip
function playAudio() {
    if (currentAudio) {
        currentAudio.currentTime = 0;
        currentAudio.play();
    }
}

// clicking a synonym searches for it automatically
function searchSynonym(word) {
    document.getElementById('word-input').value = word;
    getDefinition(word);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// show spinner while waiting on the API
function showLoader() {
    document.getElementById('output').innerHTML = `
        <div class="loader">
            <div class="spinner"></div>
            <span>Searching...</span>
        </div>
    `;
}

// friendly error message depending on what went wrong
function showError(message) {
    let text = message === 'Word not found'
        ? 'Please check your spelling and try again.'
        : 'Please check your connection and try again.';

    document.getElementById('output').innerHTML = `
        <div class="error-box">
            <strong>${message}</strong>
            ${text}
        </div>
    `;
}

// disables the search button while the fetch is running
function setLoading(isLoading) {
    let btn = document.querySelector('.search-btn');
    if (isLoading) {
        btn.classList.add('loading');
    } else {
        btn.classList.remove('loading');
    }
}
