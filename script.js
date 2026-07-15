//menu

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.querySelector(".nav-links");


if(menuToggle){

    menuToggle.addEventListener("click", function(){

        navLinks.classList.toggle("active");

    });

}



// Dark mode toggle

const darkModeToggle = document.getElementById("darkModeToggle");

const darkModeOn = localStorage.getItem("darkMode") === "true";

document.body.classList.toggle("dark-mode", darkModeOn);

if(darkModeToggle){

    darkModeToggle.checked = darkModeOn;

    darkModeToggle.addEventListener("change", function(){

        document.body.classList.toggle("dark-mode", darkModeToggle.checked);

        localStorage.setItem("darkMode", darkModeToggle.checked);

    });

}



// ===== Backend API (Google Apps Script + Google Sheets) =====
// Paste your deployed Apps Script Web App URL below (it ends in /exec)

const API_URL = "https://script.google.com/macros/s/AKfycbyrQzLILEcXEZkYlrJUuOFEjNAY13Lb5qR6UP_INfxPLsq-JGzkApnhY9GUBQNUYSoG/exec";


function fetchBirthdays(){

    return fetch(API_URL)
        .then(response => response.json());

}


function addBirthday(birthday){

    return fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({ action: "add" }, birthday))
    }).then(response => response.json());

}


function removeBirthday(id){

    return fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "remove", id: id })
    }).then(response => response.json());

}



// Get the form
const birthdayForm = document.getElementById("birthdayForm");
const photoInput = document.getElementById("photo");
const photoPreview = document.getElementById("photoPreview");

let selectedPhoto = null;

if(photoInput){

    photoInput.addEventListener("change", function(){

        const file = photoInput.files[0];

        if(!file){
            selectedPhoto = null;
            photoPreview.style.display = "none";
            return;
        }

        resizePhotoToDataURL(file, 150, function(dataUrl){

            selectedPhoto = dataUrl;

            photoPreview.src = dataUrl;
            photoPreview.style.display = "block";

        });

    });

}

if(birthdayForm){

    birthdayForm.addEventListener("submit", function(event){

        event.preventDefault();

        const firstName = document.getElementById("firstName").value;
        const role = document.getElementById("role").value;
        const dob = document.getElementById("dob").value;

        const submitButton = birthdayForm.querySelector("button[type=submit]");

        submitButton.disabled = true;
        submitButton.textContent = "Adding...";

        addBirthday({
            firstName: firstName,
            role: role,
            dob: dob,
            photo: selectedPhoto
        })
        .then(function(){

            alert(`${firstName}'s birthday has been added!`);

            birthdayForm.reset();

            selectedPhoto = null;

            if(photoPreview){
                photoPreview.style.display = "none";
            }

        })
        .catch(function(){

            alert("Something went wrong adding this birthday. Please check your connection and try again.");

        })
        .finally(function(){

            submitButton.disabled = false;
            submitButton.textContent = "Add Birthday";

        });

    });

}


// Crop an uploaded image to a centered square and shrink it to keep it small
function resizePhotoToDataURL(file, size, callback){

    const reader = new FileReader();

    reader.onload = function(event){

        const img = new Image();

        img.onload = function(){

            const canvas = document.createElement("canvas");

            canvas.width = size;
            canvas.height = size;

            const context = canvas.getContext("2d");

            const minSide = Math.min(img.width, img.height);
            const sourceX = (img.width - minSide) / 2;
            const sourceY = (img.height - minSide) / 2;

            context.drawImage(img, sourceX, sourceY, minSide, minSide, 0, 0, size, size);

            callback(canvas.toDataURL("image/jpeg", 0.8));

        };

        img.src = event.target.result;

    };

    reader.readAsDataURL(file);

}




// Display birthdays table + dashboard

const birthdayTable = document.getElementById("birthdayTableBody");


if(birthdayTable){

    fetchBirthdays().then(function(birthdays){

        // People within 15 days go on the dashboard, everyone else stays in the table
        let dashboardPeople = birthdays.filter(person => calculateDays(person.dob) <= 15);
        const tablePeople = birthdays.filter(person => calculateDays(person.dob) > 15);


        // Sort both groups, nearest birthday first
        dashboardPeople.sort((a, b) => calculateDays(a.dob) - calculateDays(b.dob));
        tablePeople.sort((a, b) => calculateDays(a.dob) - calculateDays(b.dob));


        // The dashboard only ever shows the 2 closest birthdays — bump the rest back into the table
        if(dashboardPeople.length > 2){

            tablePeople.unshift(...dashboardPeople.slice(2));
            tablePeople.sort((a, b) => calculateDays(a.dob) - calculateDays(b.dob));

            dashboardPeople = dashboardPeople.slice(0, 2);

        }


        // Render the dashboard
        const dashboard = document.getElementById("birthdayDashboard");

        if(dashboard){

            if(dashboardPeople.length === 0){

                dashboard.style.display = "none";

            } else {

                dashboard.innerHTML = "";

                dashboardPeople.forEach(person => {

                    const card = document.createElement("div");

                    card.classList.add("countdown-card");

                    card.innerHTML = `
                        <div class="name-row">
                            <div class="confetti-burst">${createConfettiPieces()}</div>
                            ${getAvatarHTML(person, "dashboard-avatar")}
                            <h2 class="countdown-name">${person.firstName}</h2>
                            <div class="confetti-burst">${createConfettiPieces()}</div>
                        </div>
                        <p class="countdown-dob">${person.dob}</p>
                        <p class="countdown-intro">It's ${person.firstName}'s birthday in...</p>
                        <div class="countdown-clock" id="clock-${person.id}">
                            <div class="clock-segment">
                                <span class="clock-value">00</span>
                                <span class="clock-label">Days</span>
                            </div>
                            <div class="clock-segment">
                                <span class="clock-value">00</span>
                                <span class="clock-label">Hours</span>
                            </div>
                            <div class="clock-segment">
                                <span class="clock-value">00</span>
                                <span class="clock-label">Mins</span>
                            </div>
                            <div class="clock-segment">
                                <span class="clock-value">00</span>
                                <span class="clock-label">Secs</span>
                            </div>
                        </div>
                    `;

                    dashboard.appendChild(card);

                });

                updateCountdownClocks(dashboardPeople);

                setInterval(() => updateCountdownClocks(dashboardPeople), 1000);

            }

        }


        tablePeople.forEach(person => {

            const row = document.createElement("tr");

            row.classList.add("clickable-row");


            row.innerHTML = `
                <td data-label="">${getAvatarHTML(person, "avatar")}</td>
                <td data-label="Name">${person.firstName}</td>
                <td data-label="Role">${person.role}</td>
                <td data-label="Date of Birth">${person.dob}</td>
                <td data-label="Days Until Birthday">
                ${calculateDays(person.dob) === 0
                ? "🎂 Today!"
                : calculateDays(person.dob) + " days"}
                </td>
                <td data-label="">
                    <button class="remove-btn" type="button">Remove</button>
                </td>
            `;


            row.addEventListener("click", function(){

                window.location.href = `person.html?id=${person.id}`;

            });


            row.querySelector(".remove-btn").addEventListener("click", function(event){

                event.stopPropagation();

                row.remove();

                removeBirthday(person.id);

            });


            birthdayTable.appendChild(row);

        });

    }).catch(function(){

        birthdayTable.innerHTML = `<tr><td colspan="6">Could not load birthdays. Check the API_URL in script.js.</td></tr>`;

    });

}




// Display full birthdays table on the search page (no dashboard, everyone included)

const searchTable = document.getElementById("searchTableBody");
const searchInput = document.getElementById("searchInput");

if(searchTable){

    function renderSearchTable(people){

        searchTable.innerHTML = "";

        people.forEach(person => {

            const row = document.createElement("tr");

            row.classList.add("clickable-row");


            row.innerHTML = `
                <td data-label="">${getAvatarHTML(person, "avatar")}</td>
                <td data-label="Name">${person.firstName}</td>
                <td data-label="Role">${person.role}</td>
                <td data-label="Date of Birth">${person.dob}</td>
                <td data-label="Days Until Birthday">
                ${calculateDays(person.dob) === 0
                ? "🎂 Today!"
                : calculateDays(person.dob) + " days"}
                </td>
                <td data-label="">
                    <button class="remove-btn" type="button">Remove</button>
                </td>
            `;


            row.addEventListener("click", function(){

                window.location.href = `person.html?id=${person.id}`;

            });


            row.querySelector(".remove-btn").addEventListener("click", function(event){

                event.stopPropagation();

                row.remove();

                removeBirthday(person.id);

            });


            searchTable.appendChild(row);

        });

    }


    // Score how well a person matches the search query — higher is a better match
    function scorePersonMatch(person, query){

        const fields = [person.firstName, person.role, person.dob];

        let bestScore = 0;

        fields.forEach(field => {

            const value = String(field).toLowerCase();

            if(value === query){
                bestScore = Math.max(bestScore, 100);
            } else if(value.startsWith(query)){
                bestScore = Math.max(bestScore, 75);
            } else if(value.includes(query)){
                bestScore = Math.max(bestScore, 50);
            }

        });

        return bestScore;

    }


    fetchBirthdays().then(function(birthdays){

        // Sort nearest birthday first
        birthdays.sort((a, b) => calculateDays(a.dob) - calculateDays(b.dob));

        renderSearchTable(birthdays);


        if(searchInput){

            searchInput.addEventListener("input", function(){

                const query = searchInput.value.trim().toLowerCase();

                if(!query){
                    renderSearchTable(birthdays);
                    return;
                }

                // Stable sort keeps ties in closest-birthday order since "birthdays" is already sorted that way
                const ranked = [...birthdays].sort((a, b) => scorePersonMatch(b, query) - scorePersonMatch(a, query));

                renderSearchTable(ranked);

            });

        }

    }).catch(function(){

        searchTable.innerHTML = `<tr><td colspan="6">Could not load birthdays. Check the API_URL in script.js.</td></tr>`;

    });

}




// Display single person's summary page

const personDetail = document.getElementById("personDetail");

if(personDetail){

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");

    fetchBirthdays().then(function(birthdays){

        const person = birthdays.find(p => String(p.id) === id);

        if(person){

            const days = calculateDays(person.dob);

            document.getElementById("personAvatar").innerHTML = getAvatarHTML(person, "person-avatar");
            document.getElementById("personName").textContent = person.firstName;
            document.getElementById("personRole").textContent = person.role;
            document.getElementById("personDob").textContent = person.dob;
            document.getElementById("personCountdown").textContent = days === 0 ? "🎂 Today!" : days + " days";

        } else {

            personDetail.innerHTML = "<p>Person not found.</p>";

        }

    }).catch(function(){

        personDetail.innerHTML = "<p>Could not load this person. Check the API_URL in script.js.</p>";

    });

}


// Get the date of the next occurrence of this birthday
function getNextBirthdayDate(date){

    // Parse as local year/month/day — new Date("YYYY-MM-DD") parses as UTC
    // midnight, which can land on the "wrong" side of local midnight
    const [, month, day] = date.split("-").map(Number);

    const today = new Date();
    const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    let birthday = new Date(todayDateOnly.getFullYear(), month - 1, day);


    // If birthday has already passed this year, use next year
    if(birthday < todayDateOnly){
        birthday = new Date(todayDateOnly.getFullYear() + 1, month - 1, day);
    }


    return birthday;

}


// Build a circular avatar — the person's photo, or a default placeholder head
function getAvatarHTML(person, className){

    if(person.photo){
        return `<img src="${person.photo}" alt="${person.firstName}" class="${className}">`;
    }

    return `<div class="${className} avatar-default"><i class="fa-solid fa-user"></i></div>`;

}


// Build a burst of randomised falling confetti pieces
function createConfettiPieces(count = 6){

    const colors = ["#ffffff", "#ffe066", "#ff6b6b", "#4dd0e1", "#a685e2", "#8ce99a"];

    let html = "";

    for(let i = 0; i < count; i++){

        const color = colors[Math.floor(Math.random() * colors.length)];
        const left = Math.floor(Math.random() * 30);
        const delay = (Math.random() * 0.8).toFixed(2);
        const duration = (1 + Math.random() * 0.6).toFixed(2);
        const drift = Math.floor(Math.random() * 30 - 15);
        const rotate = Math.floor(Math.random() * 360);

        html += `<span class="confetti-piece" style="left:${left}px; background:${color}; animation-delay:${delay}s; animation-duration:${duration}s; --drift:${drift}px; --rotate:${rotate}deg;"></span>`;

    }

    return html;

}


// Tick the dashboard countdown clocks
function updateCountdownClocks(people){

    people.forEach(person => {

        const clock = document.getElementById(`clock-${person.id}`);

        if(!clock){
            return;
        }

        const now = new Date();

        let difference = getNextBirthdayDate(person.dob) - now;

        if(difference <= 0){
            clock.innerHTML = `<div class="clock-today">🎂 Happy Birthday!!!🎉</div>`;
            return;
        }

        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        difference -= days * (1000 * 60 * 60 * 24);

        const hours = Math.floor(difference / (1000 * 60 * 60));
        difference -= hours * (1000 * 60 * 60);

        const minutes = Math.floor(difference / (1000 * 60));
        difference -= minutes * (1000 * 60);

        const seconds = Math.floor(difference / 1000);

        const values = clock.querySelectorAll(".clock-value");

        values[0].textContent = String(days).padStart(2, "0");
        values[1].textContent = String(hours).padStart(2, "0");
        values[2].textContent = String(minutes).padStart(2, "0");
        values[3].textContent = String(seconds).padStart(2, "0");

    });

}


// Calculate countdown
function calculateDays(date){

    const today = new Date();

    const difference = getNextBirthdayDate(date) - today;


    return Math.ceil(difference / (1000 * 60 * 60 * 24));

}