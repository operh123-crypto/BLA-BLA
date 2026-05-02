document.addEventListener('DOMContentLoaded', () => {
    const nameInput = document.getElementById('roast-name');
    const textInput = document.getElementById('roast-text');
    const postBtn = document.getElementById('post-btn');
    const roastsContainer = document.getElementById('roasts-container');

    // IndexedDB Setup
    const dbName = 'RoastDatabase';
    const dbVersion = 1;
    const storeName = 'roastsStore';
    let db;

    const request = indexedDB.open(dbName, dbVersion);

    request.onerror = (event) => {
        console.error("Database error: ", event.target.errorCode);
    };

    request.onsuccess = (event) => {
        db = event.target.result;
        loadRoasts();
    };

    request.onupgradeneeded = (event) => {
        db = event.target.result;
        // Create an object store with an auto-incrementing key
        const objectStore = db.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
        // Create an index to sort by timestamp (newest first)
        objectStore.createIndex('timestamp', 'timestamp', { unique: false });
    };

    function addRoastToDB(roast, callback) {
        const transaction = db.transaction([storeName], 'readwrite');
        const objectStore = transaction.objectStore(storeName);
        const request = objectStore.add(roast);

        request.onsuccess = () => {
            if(callback) callback();
        };
    }

    function loadRoasts() {
        roastsContainer.innerHTML = '';
        const transaction = db.transaction([storeName], 'readonly');
        const objectStore = transaction.objectStore(storeName);
        
        // Open a cursor to iterate through the roasts
        const request = objectStore.openCursor(null, 'prev'); // 'prev' to get newest first if sorted by ID

        let delay = 0; // For stagger animation

        request.onsuccess = (event) => {
            const cursor = event.target.result;
            if (cursor) {
                renderRoastElement(cursor.value, delay);
                delay += 0.05; // 50ms stagger per item
                cursor.continue();
            }
        };
    }

    function renderRoastElement(roast, delay = 0) {
        const card = document.createElement('div');
        card.className = 'roast-card';
        card.style.animationDelay = `${delay}s`;

        const header = document.createElement('div');
        header.className = 'roast-header';

        const nameEl = document.createElement('div');
        nameEl.className = 'roast-name';
        nameEl.textContent = roast.name;

        const timeEl = document.createElement('div');
        timeEl.className = 'roast-time';
        timeEl.textContent = roast.date;

        header.appendChild(nameEl);
        header.appendChild(timeEl);

        const textEl = document.createElement('div');
        textEl.className = 'roast-text';
        textEl.textContent = roast.text;

        card.appendChild(header);
        card.appendChild(textEl);

        roastsContainer.appendChild(card);
    }

    postBtn.addEventListener('click', () => {
        const name = nameInput.value.trim();
        const text = textInput.value.trim();

        if (name && text) {
            postBtn.textContent = 'Posting...';
            postBtn.style.opacity = '0.7';

            const newRoast = {
                name: name,
                text: text,
                date: new Date().toLocaleString(),
                timestamp: Date.now()
            };

            // Simulate slight network delay for premium feel
            setTimeout(() => {
                addRoastToDB(newRoast, () => {
                    // Clear inputs
                    nameInput.value = '';
                    textInput.value = '';
                    
                    // Reset button
                    postBtn.textContent = 'Post 🔥';
                    postBtn.style.opacity = '1';

                    // Re-render from DB
                    loadRoasts();
                });
            }, 300);
        } else {
            // Add a little shake animation class if empty
            postBtn.style.transform = 'translateX(5px)';
            setTimeout(() => postBtn.style.transform = 'translateX(-5px)', 50);
            setTimeout(() => postBtn.style.transform = 'translateX(5px)', 100);
            setTimeout(() => postBtn.style.transform = 'translateX(0)', 150);
        }
    });
});
