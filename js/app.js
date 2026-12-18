let mh_map = null
let mh_routeMap = null
let mh_routeCityId = ""
let mh_routeVersion = 0
let mh_routeAutocompletes = []
let mh_routeActive = false
let mh_stopNumber = 0
let mh_mapsReady = false
let mh_mapsFailed = false
let mh_service = null
let mh_infoWindow = null
let mh_directionsRenderer = null
let mh_placesMarkers = []
let mh_activeCityId = ""
let mh_searchVersion = 0
let mh_detailVersion = 0
let mh_categoryResults = {}
let mh_pendingCategories = {}
let mh_categoryErrors = {}
let mh_venueRequested = false
let mh_hostVenue = null
let mh_fitKey = ""
let mh_cityData = []
const mh_placeTypes = {
    stadium: "stadium",
    restaurant: "restaurant",
    hotel: "lodging",
    attraction: "tourist_attraction"
}

const mh_placeLabels = {
    stadium: "Stadium",
    restaurant: "Restaurant",
    hotel: "Hotel",
    attraction: "Attraction"
}

const mh_dom = {}

document.addEventListener("DOMContentLoaded", () => {
    mh_saveDomItems()
    mh_setupMenu()
    mh_setupScreens()
    mh_setupForms()
    mh_setupSelects()
    mh_loadLocalData()
    mh_registerServiceWorker()
})

function mh_saveDomItems() {
    mh_dom.menuButton = document.getElementById("mh_menuButton")
    mh_dom.mainNav = document.getElementById("mh_mainNav")
    mh_dom.cityCards = document.getElementById("mh_cityCards")
    mh_dom.countryFilter = document.getElementById("mh_countryFilter")
    mh_dom.categoryFilter = document.getElementById("mh_categoryFilter")
    mh_dom.searchInput = document.getElementById("mh_searchInput")
    mh_dom.filterError = document.getElementById("mh_filterError")
    mh_dom.citySelect = document.getElementById("mh_citySelect")
    mh_dom.routeCity = document.getElementById("mh_routeCity")
    mh_dom.mapError = document.getElementById("mh_mapError")
    mh_dom.placeStatus = document.getElementById("mh_placeStatus")
    mh_dom.routeForm = document.getElementById("mh_routeForm")
    mh_dom.routeError = document.getElementById("mh_routeError")
    mh_dom.startInput = document.getElementById("mh_startInput")
    mh_dom.endInput = document.getElementById("mh_endInput")
    mh_dom.travelMode = document.getElementById("mh_travelMode")
    mh_dom.waypointList = document.getElementById("mh_waypointList")
    mh_dom.directions = document.getElementById("mh_directions")
    mh_dom.toggleDirections = document.getElementById("mh_toggleDirections")
    mh_dom.currencyForm = document.getElementById("mh_currencyForm")
    mh_dom.currencyAmount = document.getElementById("mh_currencyAmount")
    mh_dom.currencyPair = document.getElementById("mh_currencyPair")
    mh_dom.currencyResult = document.getElementById("mh_currencyResult")
    mh_dom.currencyError = document.getElementById("mh_currencyError")
    mh_dom.currencySource = document.getElementById("mh_currencySource")
    mh_dom.translateForm = document.getElementById("mh_translateForm")
    mh_dom.translateText = document.getElementById("mh_translateText")
    mh_dom.translateLanguage = document.getElementById("mh_translateLanguage")
    mh_dom.translateResult = document.getElementById("mh_translateResult")
    mh_dom.translateError = document.getElementById("mh_translateError")
    mh_dom.translateSource = document.getElementById("mh_translateSource")
}

function mh_setupMenu() {
    mh_dom.menuButton.addEventListener("click", () => {
        const isOpen = mh_dom.mainNav.classList.toggle("mh_navOpen")
        mh_dom.menuButton.setAttribute("aria-expanded", String(isOpen))
    })
    mh_dom.mainNav.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            mh_dom.mainNav.classList.remove("mh_navOpen")
            mh_dom.menuButton.setAttribute("aria-expanded", "false")
        })
    })
}

function mh_setupScreens() {
    window.addEventListener("hashchange", mh_showScreen)
    document.getElementById("mh_closeDialog").addEventListener("click", () => {
        document.getElementById("mh_cityDialog").close()
    })
    document.getElementById("mh_cityDialog").addEventListener("click", event => {
        if (event.target === event.currentTarget) event.currentTarget.close()
    })
    mh_showScreen()
}

function mh_showScreen() {
    let sectionId = location.hash.slice(1) || "mh_homeSection"
    if (sectionId === "mh_hostTitle") sectionId = "mh_destinationsSection"
    const screens = Array.from(document.querySelectorAll(".mh_screen"))
    if (!screens.some(screen => screen.id === sectionId)) sectionId = "mh_homeSection"
    screens.forEach(screen => screen.hidden = screen.id !== sectionId)
    mh_dom.mainNav.querySelectorAll("a").forEach(link => {
        if (link.getAttribute("href") === "#" + sectionId) link.setAttribute("aria-current", "page")
        else link.removeAttribute("aria-current")
    })
    mh_dom.mainNav.classList.remove("mh_navOpen")
    mh_dom.menuButton.setAttribute("aria-expanded", "false")
    const dialog = document.getElementById("mh_cityDialog")
    if (dialog.open) dialog.close()
    window.scrollTo(0, 0)
    mh_dropdowns.forEach(item => item.dropdown.open = false)
    if (mh_mapsReady && !mh_mapsFailed) {
        if (sectionId === "mh_mapSection") mh_initCityMap()
        if (sectionId === "mh_routeSection") mh_initRouteMap()
    }
}

async function mh_loadLocalData() {
    try {
        let data = window.mh_offlineData
        // Live Server uses the original JSON file; direct file opening uses the local copy.
        if (location.protocol !== "file:") {
            try {
                const response = await fetch("data/worldcup.json")
                if (response.ok) data = await response.json()
            } catch (error) {
                // Use the local backup when the data request is unavailable.
            }
        }
        if (!data) throw new Error("City data could not be loaded.")
        mh_cityData = data.cities
        mh_fillCitySelect()
        mh_showCards()
        mh_fillWaypoints()
        mh_updateMapForCity()
    } catch (error) {
        mh_showError(mh_dom.filterError, error.message)
    }
}

function mh_setupForms() {
    document.getElementById("mh_filterForm").addEventListener("submit", event => event.preventDefault())
    mh_dom.countryFilter.addEventListener("change", mh_showCards)
    mh_dom.categoryFilter.addEventListener("change", mh_showCards)
    mh_dom.searchInput.addEventListener("input", mh_showCards)
    mh_dom.citySelect.addEventListener("change", () => {
        mh_dom.routeCity.value = mh_dom.citySelect.value
        mh_refreshSelect(mh_dom.routeCity)
        mh_updateMapForCity()
        if (mh_routeCityId !== mh_dom.routeCity.value) {
            mh_resetRouteForCity()
            mh_fillWaypoints()
        }
        if (mh_routeMap) {
            const city = mh_getSelectedCity()
            mh_routeMap.setCenter({ lat: city.lat, lng: city.lng })
            mh_routeMap.setZoom(11)
        }
    })
    mh_dom.routeCity.addEventListener("change", () => {
        mh_dom.citySelect.value = mh_dom.routeCity.value
        mh_dom.citySelect.dispatchEvent(new Event("change"))
    })
    document.querySelectorAll(".mh_poiCheck").forEach(item => item.addEventListener("change", mh_searchNearbyPlaces))
    document.getElementById("mh_addStop").addEventListener("click", mh_addCustomStop)
    document.getElementById("mh_clearRoute").addEventListener("click", mh_clearRoute)
    mh_dom.routeForm.addEventListener("input", event => {
        if (event.target.type === "text") event.target.dataset.placeId = ""
        if (mh_routeActive) mh_clearRouteResults()
    })
    mh_dom.travelMode.addEventListener("change", () => {
        if (mh_routeActive) mh_clearRouteResults()
    })
    mh_dom.routeForm.addEventListener("submit", event => {
        event.preventDefault()
        mh_calculateRoute()
    })
    mh_dom.toggleDirections.addEventListener("click", mh_toggleDirectionsPanel)
    mh_dom.currencyForm.addEventListener("submit", event => {
        event.preventDefault()
        mh_convertCurrency()
    })
    mh_dom.translateForm.addEventListener("submit", event => {
        event.preventDefault()
        mh_translateText()
    })
}

// ========== Dropdown controls ==========
// Keep the actual select fields for the existing form logic.
const mh_dropdowns = new Map()

function mh_setupSelects()
{
    document.querySelectorAll("select.mh_inputField").forEach(select => {
        const dropdown = document.createElement("details")
        dropdown.className = "mh_selectBox"
        const summary = document.createElement("summary")
        summary.className = "mh_selectTrigger"
        const menu = document.createElement("div")
        menu.className = "mh_selectOptions"
        dropdown.append(summary, menu)
        select.insertAdjacentElement("afterend", dropdown)
        select.hidden = true
        mh_dropdowns.set(select, { dropdown, summary, menu })
        const label = document.querySelector('label[for="' + select.id + '"]')
        if (label) {
            label.id = select.id + "_label"
            summary.setAttribute("aria-label", label.textContent.trim())
            label.addEventListener("click", event => {
                event.preventDefault()
                summary.focus()
            })
        }
        select.addEventListener("change", () => mh_refreshSelect(select))
        dropdown.addEventListener("toggle", () => {
            if (dropdown.open) {
                mh_dropdowns.forEach(item => {
                    if (item.dropdown !== dropdown) item.dropdown.open = false
                })
            }
        })
        dropdown.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                dropdown.open = false
                summary.focus()
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault()
                dropdown.open = true
                const buttons = Array.from(menu.querySelectorAll("button"))
                const index = buttons.indexOf(document.activeElement)
                const next = index < 0 ? 0 : (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length
                if (buttons[next]) buttons[next].focus()
            }
        })
        mh_refreshSelect(select)
    })
    document.addEventListener("click", event => {
        mh_dropdowns.forEach(item => {
            if (!item.dropdown.contains(event.target)) item.dropdown.open = false
        })
    })
}

function mh_refreshSelect(select)
{
    const item = mh_dropdowns.get(select)
    if (!item) return
    const option = select.selectedOptions[0]
    item.summary.textContent = option ? option.textContent : "Select an option"
    const label = document.querySelector('label[for="' + select.id + '"]')
    if (label) item.summary.setAttribute("aria-label", label.textContent.trim() + ": " + item.summary.textContent)
    item.menu.innerHTML = ""
    Array.from(select.options).forEach(choice => {
        const button = document.createElement("button")
        button.type = "button"
        button.className = "mh_selectOption"
        button.textContent = choice.textContent
        button.setAttribute("aria-pressed", String(choice.value === select.value))
        button.addEventListener("click", () => {
            select.value = choice.value
            item.dropdown.open = false
            select.dispatchEvent(new Event("change"))
            item.summary.focus()
        })
        item.menu.appendChild(button)
    })
}

function mh_fillCitySelect() {
    mh_dom.citySelect.innerHTML = ""
    mh_dom.routeCity.innerHTML = ""
    mh_cityData.forEach(city => {
        const option = document.createElement("option")
        option.value = city.id
        option.textContent = `${city.city}, ${city.country}`
        mh_dom.citySelect.appendChild(option)
        mh_dom.routeCity.appendChild(option.cloneNode(true))
    })
    mh_refreshSelect(mh_dom.citySelect)
    mh_refreshSelect(mh_dom.routeCity)
    mh_resetRouteForCity()
}

function mh_showCards() {
    mh_clearError(mh_dom.filterError)
    const country = mh_dom.countryFilter.value
    const category = mh_dom.categoryFilter.value
    const search = mh_dom.searchInput.value.trim().toLowerCase()
    if (search.length > 40) {
        mh_showError(mh_dom.filterError, "Search is too long. Please use fewer than 40 characters.")
        return
    }
    const filtered = mh_cityData.filter(city => {
        const countryOk = country === "all" || city.country === country
        const categoryOk = category === "all" || city.places.some(place => place.category === category)
        const cityText = `${city.city} ${city.country} ${city.stadium} ${city.summary} ${city.tags.join(" ")} ${city.places.map(place => place.name + " " + place.category).join(" ")}`.toLowerCase()
        const searchOk = search === "" || cityText.includes(search)
        return countryOk && categoryOk && searchOk
    })
    mh_dom.cityCards.innerHTML = ""
    document.getElementById("mh_cityCount").textContent = filtered.length + (filtered.length === 1 ? " city" : " cities")
    if (filtered.length === 0) {
        mh_showError(mh_dom.filterError, "No matching city was found. Please change the filter or search text.")
        return
    }
    filtered.forEach(city => mh_dom.cityCards.appendChild(mh_createCityCard(city)))
}

function mh_createCityCard(city) {
    const card = document.createElement("button")
    card.type = "button"
    card.className = "mh_cityCard"
    card.setAttribute("aria-label", "View details for " + city.city)
    card.innerHTML = `
        <img src="${city.image}" alt="" loading="lazy">
        <span class="mh_cardBody">
            <span><span class="mh_cardCountry">${city.country}</span><span class="mh_cardName">${city.city}</span></span>
            <span class="mh_cardArrow" aria-hidden="true">↗</span>
        </span>`
    card.addEventListener("click", () => mh_openCityDialog(city))
    return card
}

function mh_openCityDialog(city) {
    const dialog = document.getElementById("mh_cityDialog")
    document.getElementById("mh_dialogContent").innerHTML = `
        <img class="mh_dialogPhoto" src="${city.image}" alt="${city.photoCredit ? "Photograph" : "Illustrative cityscape"} of ${city.city}">
        <div class="mh_dialogBody">
            ${city.photoCredit ? '<a class="mh_photoCredit" href="' + city.photoCredit.url + '" target="_blank" rel="noopener noreferrer">Photo: ' + city.photoCredit.author + ' · ' + city.photoCredit.license + '</a>' : ''}
            <p class="mh_dialogCountry">${city.country}</p>
            <h2 id="mh_dialogTitle">${city.city}</h2>
            <p class="mh_dialogSummary">${city.summary}</p>
            <dl class="mh_dialogFacts">
                <div><dt>Stadium</dt><dd>${city.stadium}</dd></div>
                <div><dt>Currency</dt><dd>${city.currency}</dd></div>
                ${city.capacity ? "<div><dt>Capacity</dt><dd>" + city.capacity.toLocaleString("en-IE") + "</dd></div>" : ""}
                ${city.matches && city.matches.length ? "<div><dt>Matches</dt><dd>" + city.matches.join(", ") + "</dd></div>" : ""}
            </dl>
            <p class="mh_dialogLanguage">${city.language}</p>
            <button type="button" class="mh_primaryButton" id="mh_dialogMap">Explore on map <span aria-hidden="true">↗</span></button>
        </div>`
    document.getElementById("mh_dialogMap").addEventListener("click", () => {
        mh_dom.categoryFilter.value = "all"
        mh_refreshSelect(mh_dom.categoryFilter)
        document.querySelectorAll(".mh_poiCheck").forEach(check => check.checked = check.value === "stadium")
        mh_dom.citySelect.value = city.id
        mh_dom.citySelect.dispatchEvent(new Event("change"))
        mh_showCards()
        dialog.close()
        location.hash = "mh_mapSection"
    })
    dialog.showModal()
}

function mh_getSelectedCity() {
    return mh_cityData.find(city => city.id === mh_dom.citySelect.value) || mh_cityData[0]
}

function mh_getVisibleCategories() {
    return Array.from(document.querySelectorAll(".mh_poiCheck:checked")).map(item => item.value)
}

// Google Maps is initialized only when its section is visible.
window.mh_loadMap = function()
{
    mh_mapsReady = true
    if (!mh_dom.directions) return
    const mapSection = document.getElementById("mh_mapSection")
    const routeSection = document.getElementById("mh_routeSection")
    if (!mapSection.hidden) mh_initCityMap()
    if (!routeSection.hidden) mh_initRouteMap()
}

// Called if the script fails to load or Google rejects the API key.
window.mh_mapsLoadFailed = function()
{
    mh_mapsFailed = true
    mh_mapsReady = false
    const message = "Google Maps could not load. Check the API key, enabled APIs and allowed website in Google Cloud."
    const mapStatus = document.getElementById("mh_mapStatus")
    const routeStatus = document.getElementById("mh_routeMapStatus")
    mapStatus.hidden = false
    mapStatus.textContent = message
    routeStatus.hidden = false
    routeStatus.textContent = message
}

window.gm_authFailure = window.mh_mapsLoadFailed

function mh_mapCentre()
{
    const city = mh_getSelectedCity()
    if (city) return { lat: city.lat, lng: city.lng }
    return { lat: 43.6332, lng: -79.4186 }
}

function mh_initCityMap()
{
    if (mh_map) {
        google.maps.event.trigger(mh_map, "resize")
        mh_updateMapForCity()
        return
    }
    try {
        mh_map = new google.maps.Map(document.getElementById("mh_map"), {
            mapId: mh_googleMapId,
            zoom: 12,
            center: mh_mapCentre(),
            mapTypeId: "roadmap",
            clickableIcons: false,
            mapTypeControl: false
        })
        mh_infoWindow = new google.maps.InfoWindow({ maxWidth: 320 })
        mh_infoWindow.addListener("closeclick", () => mh_detailVersion++)
        document.getElementById("mh_mapStatus").hidden = true
        // Search results and photos come from Google Places, not local illustrations.
        try {
            mh_service = new google.maps.places.PlacesService(mh_map)
            mh_updateMapForCity()
        } catch (error) {
            mh_showError(mh_dom.mapError, "Nearby Places is unavailable. Check the Places API.")
        }
    } catch (error) {
        mh_map = null
        const status = document.getElementById("mh_mapStatus")
        status.hidden = false
        status.textContent = "The city map could not be initialized."
    }
}

function mh_initRouteMap()
{
    if (mh_routeMap) {
        google.maps.event.trigger(mh_routeMap, "resize")
        return
    }
    try {
        mh_routeMap = new google.maps.Map(document.getElementById("mh_routeMap"), {
            zoom: 11,
            center: mh_mapCentre(),
            mapTypeId: "roadmap"
        })
        document.getElementById("mh_routeMapStatus").hidden = true
        mh_directionsRenderer = new google.maps.DirectionsRenderer({ draggable: true })
        mh_directionsRenderer.setMap(mh_routeMap)
        mh_directionsRenderer.addListener("directions_changed", mh_updateRouteInputsAfterDrag)
        mh_initRouteAutocomplete()
    } catch (error) {
        if (!mh_routeMap) {
            const status = document.getElementById("mh_routeMapStatus")
            status.hidden = false
            status.textContent = "The route map could not be initialized."
        }
        mh_showError(mh_dom.routeError, "Directions service is unavailable. Check the Directions API.")
    }
}

// ========== Google Places ==========

function mh_updateMapForCity()
{
    const city = mh_getSelectedCity()
    if (!city || !mh_map || mh_mapsFailed) return

    if (mh_activeCityId !== city.id) {
        mh_activeCityId = city.id
        mh_searchVersion++
        mh_detailVersion++
        mh_categoryResults = {}
        mh_pendingCategories = {}
        mh_categoryErrors = {}
        mh_venueRequested = false
        mh_hostVenue = null
        mh_fitKey = ""
        mh_infoWindow.close()
        mh_clearMarkers()
        mh_map.setCenter({ lat: city.lat, lng: city.lng })
        mh_map.setZoom(12)
    }
    mh_searchNearbyPlaces()
}

function mh_searchNearbyPlaces()
{
    const city = mh_getSelectedCity()
    if (!city || !mh_map || mh_mapsFailed) return
    if (!mh_service) {
        mh_showError(mh_dom.mapError, "Google Places is not available.")
        return
    }

    const selected = mh_getVisibleCategories()
    mh_detailVersion++
    mh_infoWindow.close()

    // Keep only results for the categories that are currently selected.
    Object.keys(mh_placeTypes).forEach(category => {
        if (!selected.includes(category)) {
            delete mh_categoryResults[category]
            delete mh_categoryErrors[category]
        }
    })

    // Retrieve the selected host stadium by the original Place ID as well.
    // Nearby Search may otherwise omit the tournament venue.
    if (selected.includes("stadium") && city.placeId && !mh_venueRequested) {
        mh_venueRequested = true
        const venueVersion = mh_searchVersion
        mh_service.getDetails({
            placeId: city.placeId,
            fields: ["place_id", "name", "geometry", "rating", "formatted_address", "photos"]
        }, (venue, status) => {
            if (venueVersion !== mh_searchVersion) return
            if (status === "OK" && venue && venue.geometry && venue.place_id) {
                mh_hostVenue = venue
                mh_renderNearbyPlaces()
            }
        })
    }

    selected.forEach(category => {
        if (mh_categoryResults[category] || mh_pendingCategories[category]) return
        delete mh_categoryErrors[category]
        mh_pendingCategories[category] = true
        const version = mh_searchVersion

        mh_service.nearbySearch({
            location: { lat: city.lat, lng: city.lng },
            radius: 6000,
            type: mh_placeTypes[category]
        }, (results, status) => {
            if (version !== mh_searchVersion) return
            delete mh_pendingCategories[category]
            if (!mh_getVisibleCategories().includes(category)) return

            if (status === "OK" && results) {
                mh_categoryResults[category] = results.filter(place => place.geometry && place.place_id)
            } else if (status === "ZERO_RESULTS") {
                mh_categoryResults[category] = []
            } else {
                mh_categoryErrors[category] = status
            }
            mh_renderNearbyPlaces()
        })
    })
    mh_renderNearbyPlaces()
}

function mh_clearMarkers()
{
    mh_placesMarkers.forEach(item => item.marker.map = null)
    mh_placesMarkers = []
}

function mh_renderNearbyPlaces()
{
    const selected = mh_getVisibleCategories()
    const places = []
    const seen = new Set()

    selected.forEach(category => {
        const results = mh_categoryResults[category] || []
        const displayResults = category === "stadium" && mh_hostVenue ? [mh_hostVenue, ...results] : results
        displayResults.forEach(place => {
            if (!seen.has(place.place_id)) {
                seen.add(place.place_id)
                places.push({ place: place, category: category })
            }
        })
    })

    // Remove only markers that are no longer part of the selected results.
    mh_placesMarkers = mh_placesMarkers.filter(item => {
        if (seen.has(item.place.place_id)) return true
        item.marker.map = null
        return false
    })

    places.forEach(item => {
        let markerItem = mh_placesMarkers.find(old => old.place.place_id === item.place.place_id && old.category === item.category)
        if (!markerItem) {
            const stale = mh_placesMarkers.find(old => old.place.place_id === item.place.place_id)
            if (stale) {
                stale.marker.map = null
                mh_placesMarkers = mh_placesMarkers.filter(old => old !== stale)
            }
            const marker = mh_createGooglePlaceMarker(item.place, item.category)
            markerItem = { place: item.place, category: item.category, marker: marker }
            mh_placesMarkers.push(markerItem)
        }
    })

    const loading = selected.some(category => mh_pendingCategories[category])
    const fitKey = places.map(item => item.place.place_id).sort().join("|")
    if (!loading && fitKey !== mh_fitKey) {
        mh_fitKey = fitKey
        if (places.length === 1) {
            mh_map.panTo(places[0].place.geometry.location)
            mh_map.setZoom(14)
        } else if (places.length > 1) {
            const bounds = new google.maps.LatLngBounds()
            places.forEach(item => bounds.extend(item.place.geometry.location))
            mh_map.fitBounds(bounds, 60)
        }
    }
    mh_dom.placeStatus.textContent = loading ? "Searching nearby places..." :
        selected.length === 0 ? "Select a category." :
        places.length === 0 ? "No places found." : ""

    const errors = selected.filter(category => mh_categoryErrors[category])
    mh_dom.mapError.textContent = errors.map(category =>
        mh_placeLabels[category] + " search: " + mh_categoryErrors[category]
    ).join(". ")
}

function mh_createGooglePlaceMarker(place, category)
{
    const markerContent = document.createElement("div")
    markerContent.className = "mh_placeMarker"
    markerContent.dataset.category = category
    markerContent.setAttribute("aria-hidden", "true")
    const marker = new google.maps.marker.AdvancedMarkerElement({
        map: mh_map,
        position: place.geometry.location,
        content: markerContent,
        title: place.name
    })
    marker.addListener("click", () => mh_openGooglePlace(marker, place, category))
    return marker
}

function mh_addPlaceText(parent, tag, className, value)
{
    if (!value) return null
    const element = document.createElement(tag)
    element.className = className
    element.textContent = value
    parent.appendChild(element)
    return element
}

function mh_placePopup(place, category, detailStatus)
{
    const card = document.createElement("div")
    card.className = "mh_infoWindow mh_googlePlaceCard"
    const imagePhoto = place.photos && place.photos[0]
    let photoUrl = ""
    if (imagePhoto) {
        try {
            photoUrl = imagePhoto.getUrl({ maxWidth: 600, maxHeight: 360 })
        } catch (error) {
            photoUrl = ""
        }
    }

    if (photoUrl) {
        const image = document.createElement("img")
        image.src = photoUrl
        image.alt = place.name
        image.className = "mh_googlePlacePhoto"
        image.addEventListener("error", () => image.hidden = true)
        card.appendChild(image)

        // Google requires the photographer attribution when a Places photo is displayed.
        const attributions = imagePhoto.html_attributions || []
        if (attributions.length) {
            const credit = document.createElement("div")
            credit.className = "mh_photoCredit"
            credit.innerHTML = attributions.join(" · ")
            card.appendChild(credit)
        }
    }

    mh_addPlaceText(card, "h3", "mh_placeTitle", place.name)
    const rating = place.rating ? " · ★ " + place.rating + (place.user_ratings_total ? " (" + place.user_ratings_total + ")" : "") : ""
    mh_addPlaceText(card, "p", "mh_placeMeta", mh_placeLabels[category] + rating)
    mh_addPlaceText(card, "p", "mh_placeAddress", place.formatted_address || place.vicinity)
    mh_addPlaceText(card, "p", "mh_placePhone", place.international_phone_number)
    mh_addPlaceText(card, "p", "mh_placeNote", detailStatus)
    return card
}

function mh_openGooglePlace(marker, place, category)
{
    const version = ++mh_detailVersion
    mh_infoWindow.setContent(mh_placePopup(place, category, "Loading details..."))
    mh_infoWindow.open({ map: mh_map, anchor: marker })

    mh_service.getDetails({
        placeId: place.place_id,
        fields: ["name", "formatted_address", "rating", "user_ratings_total", "international_phone_number", "photos"]
    }, (details, status) => {
        if (version !== mh_detailVersion) return
        if (status === "OK" && details) {
            const data = Object.assign({}, place, details)
            mh_infoWindow.setContent(mh_placePopup(data, category, ""))
        } else {
            mh_infoWindow.setContent(mh_placePopup(place, category, "Additional details are unavailable."))
        }
    })
}

// Starting locations are suggestions only. Visitors can change both addresses.
const mh_defaultLocations = {
    stadium1: ["Newark Liberty International Airport (EWR), Newark, NJ, USA", "MetLife Stadium, East Rutherford, NJ, USA"],
    stadium2: ["Los Angeles International Airport (LAX), Los Angeles, CA, USA", "SoFi Stadium, Inglewood, CA, USA"],
    stadium3: ["Dallas Fort Worth International Airport (DFW), Texas, USA", "AT&T Stadium, Arlington, TX, USA"],
    stadium4: ["San Francisco International Airport (SFO), California, USA", "Levi's Stadium, Santa Clara, CA, USA"],
    stadium5: ["Kansas City International Airport (MCI), Missouri, USA", "Arrowhead Stadium, Kansas City, MO, USA"],
    stadium6: ["Mexico City International Airport (MEX), Mexico City, Mexico", "Estadio Azteca, Mexico City, Mexico"],
    stadium7: ["Guadalajara International Airport (GDL), Jalisco, Mexico", "Estadio Akron, Zapopan, Jalisco, Mexico"],
    stadium8: ["Vancouver International Airport (YVR), Richmond, BC, Canada", "BC Place, Vancouver, BC, Canada"],
    stadium9: ["Toronto Pearson International Airport (YYZ), Mississauga, ON, Canada", "BMO Field, Toronto, ON, Canada"]
}

function mh_updateRouteBounds() {
    const city = mh_getSelectedCity()
    if (!city || !mh_routeAutocompletes.length) return
    const bounds = new google.maps.LatLngBounds(
        { lat: city.lat - 0.4, lng: city.lng - 0.5 },
        { lat: city.lat + 0.4, lng: city.lng + 0.5 }
    )
    mh_routeAutocompletes.forEach(item => item.autocomplete.setBounds(bounds))
}

function mh_attachRouteAutocomplete(input) {
    if (!mh_mapsReady || !google.maps.places || !google.maps.places.Autocomplete) return
    if (mh_routeAutocompletes.some(item => item.input === input)) return
    try {
        const autocomplete = new google.maps.places.Autocomplete(input, {
            fields: ["place_id", "formatted_address", "name"],
            strictBounds: false
        })
        autocomplete.addListener("place_changed", () => {
            const place = autocomplete.getPlace()
            input.dataset.placeId = place.place_id || ""
            if (mh_routeActive) mh_clearRouteResults()
        })
        mh_routeAutocompletes.push({ input, autocomplete })
        mh_updateRouteBounds()
    } catch (error) {
        // Manual addresses still work if autocomplete is unavailable.
    }
}

function mh_initRouteAutocomplete() {
    mh_attachRouteAutocomplete(mh_dom.startInput)
    mh_attachRouteAutocomplete(mh_dom.endInput)
    document.querySelectorAll(".mh_customStopInput").forEach(mh_attachRouteAutocomplete)
}

function mh_removeStopAutocomplete(input) {
    const item = mh_routeAutocompletes.find(item => item.input === input)
    if (!item) return
    google.maps.event.clearInstanceListeners(item.autocomplete)
    item.autocomplete.unbindAll()
    mh_routeAutocompletes = mh_routeAutocompletes.filter(item => item.input !== input)
}

function mh_addCustomStop() {
    const row = document.createElement("div")
    row.className = "mh_customStop"
    const input = document.createElement("input")
    input.type = "text"
    input.className = "mh_inputField mh_customStopInput"
    input.name = "mh_custom_stop_" + (++mh_stopNumber)
    input.autocomplete = "off"
    input.placeholder = "Enter a stop"
    input.setAttribute("aria-label", "Custom stop address")
    const remove = document.createElement("button")
    remove.type = "button"
    remove.className = "mh_removeStop"
    remove.textContent = "×"
    remove.setAttribute("aria-label", "Remove stop")
    remove.addEventListener("click", () => {
        mh_removeStopAutocomplete(input)
        row.remove()
        if (mh_routeActive) mh_clearRouteResults()
    })
    row.append(input, remove)
    document.getElementById("mh_customStops").appendChild(row)
    mh_attachRouteAutocomplete(input)
    if (mh_routeActive) mh_clearRouteResults()
    input.focus()
}

function mh_clearRouteResults() {
    mh_routeVersion++
    mh_routeActive = false
    mh_clearError(mh_dom.routeError)
    mh_dom.directions.style.display = "block"
    mh_dom.directions.innerHTML = '<p class="mh_routeHint">Select Get Directions to view your route.</p>'
    mh_dom.toggleDirections.hidden = true
    if (mh_directionsRenderer) {
        mh_directionsRenderer.setMap(null)
        mh_directionsRenderer = new google.maps.DirectionsRenderer({ draggable: true })
        mh_directionsRenderer.setMap(mh_routeMap)
        mh_directionsRenderer.addListener("directions_changed", mh_updateRouteInputsAfterDrag)
    }
}

function mh_clearRoute() {
    mh_clearRouteResults()
    mh_dom.startInput.value = ""
    mh_dom.endInput.value = ""
    mh_dom.startInput.dataset.placeId = ""
    mh_dom.endInput.dataset.placeId = ""
    document.querySelectorAll(".mh_waypointCheck").forEach(input => input.checked = false)
    document.querySelectorAll(".mh_customStopInput").forEach(mh_removeStopAutocomplete)
    document.getElementById("mh_customStops").innerHTML = ""
    const city = mh_getSelectedCity()
    if (city && mh_routeMap) {
        mh_routeMap.setCenter({ lat: city.lat, lng: city.lng })
        mh_routeMap.setZoom(11)
    }
}

function mh_resetRouteForCity() {
    mh_routeCityId = mh_dom.routeCity.value
    mh_clearRoute()
    const locations = mh_defaultLocations[mh_routeCityId]
    if (locations) {
        mh_dom.startInput.value = locations[0]
        mh_dom.endInput.value = locations[1]
    }
    mh_updateRouteBounds()
}

function mh_fillWaypoints() {
    const city = mh_getSelectedCity()
    mh_dom.waypointList.innerHTML = ""
    if (!city) return
    city.places.filter(place => place.category !== "stadium").forEach(place => {
        const label = document.createElement("label")
        label.innerHTML = `<input type="checkbox" class="mh_waypointCheck" value="${place.name}, ${city.city}" data-lat="${place.lat}" data-lng="${place.lng}"> ${place.name}`
        mh_dom.waypointList.appendChild(label)
    })
}

function mh_calculateRoute() {
    mh_clearRouteResults()
    const start = mh_dom.startInput.value.trim()
    const end = mh_dom.endInput.value.trim()
    if (start.length < 3) {
        mh_showError(mh_dom.routeError, "Start error: please enter at least 3 characters.")
        return
    }
    if (end.length < 3) {
        mh_showError(mh_dom.routeError, "End error: please enter at least 3 characters.")
        return
    }
    const waypoints = Array.from(document.querySelectorAll(".mh_waypointCheck:checked")).map(item => {
        const lat = Number(item.dataset.lat)
        const lng = Number(item.dataset.lng)
        const location = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : item.value
        return { location, stopover: true }
    })
    const customStops = Array.from(document.querySelectorAll(".mh_customStopInput"))
    for (const input of customStops) {
        if (input.value.trim().length < 3) {
            mh_showError(mh_dom.routeError, "Enter an address for each custom stop or remove the empty stop.")
            return
        }
        waypoints.push({
            location: input.dataset.placeId ? { placeId: input.dataset.placeId } : input.value.trim(),
            stopover: true
        })
    }
    if (!mh_directionsRenderer || mh_mapsFailed) {
        mh_showError(mh_dom.routeError, "Google Maps directions are not ready. Check the API key and Directions API.")
        return
    }
    if (waypoints.length && mh_dom.travelMode.value === "TRANSIT") {
        mh_showError(mh_dom.routeError, "Remove optional stops to use public transport.")
        return
    }
    const city = mh_getSelectedCity()
    const regions = { USA: "us", Canada: "ca", Mexico: "mx" }
    const request = {
        origin: mh_dom.startInput.dataset.placeId ? { placeId: mh_dom.startInput.dataset.placeId } : start,
        destination: mh_dom.endInput.dataset.placeId ? { placeId: mh_dom.endInput.dataset.placeId } : end,
        travelMode: google.maps.TravelMode[mh_dom.travelMode.value],
        region: regions[city.country]
    }
    const version = ++mh_routeVersion
    if (mh_dom.travelMode.value !== "TRANSIT") {
        request.waypoints = waypoints
        request.optimizeWaypoints = false
    }
    mh_routeActive = true
    mh_dom.directions.innerHTML = '<p class="mh_routeHint">Finding your route...</p>'
    const directionsService = new google.maps.DirectionsService()
    directionsService.route(request, (route, status) => {
        if (version !== mh_routeVersion) return
        if (status === google.maps.DirectionsStatus.OK) {
            mh_dom.directions.style.display = "block"
            mh_dom.toggleDirections.hidden = false
            mh_dom.toggleDirections.textContent = "Hide directions"
            mh_directionsRenderer.setDirections(route)
        } else {
            mh_routeActive = false
            mh_dom.directions.innerHTML = '<p class="mh_routeHint">No route to display.</p>'
            if (status === "NOT_FOUND") {
                mh_showError(mh_dom.routeError, "Location not found. Choose an address from the suggestions or enter its full address.")
            } else if (status === "ZERO_RESULTS") {
                mh_showError(mh_dom.routeError, "No route found for this transport mode. Try another mode or location.")
            } else {
                mh_showError(mh_dom.routeError, "Directions are unavailable (" + status + "). Please try again.")
            }
        }
    })
}

// ========== Directions ==========

function mh_routeText(html)
{
    const text = document.createElement("div")
    text.innerHTML = html || ""
    return text.textContent.trim()
}

function mh_renderDirections(result)
{
    const route = result.routes[0]
    if (!route) return
    const panel = mh_dom.directions
    panel.innerHTML = ""

    let distance = 0
    let seconds = 0
    route.legs.forEach(leg => {
        distance += leg.distance ? leg.distance.value : 0
        seconds += leg.duration ? leg.duration.value : 0
    })

    const summary = document.createElement("div")
    summary.className = "mh_routeSummary"
    const distanceBox = document.createElement("div")
    mh_addPlaceText(distanceBox, "small", "", "Distance")
    mh_addPlaceText(distanceBox, "strong", "", (distance / 1000).toFixed(1) + " km")
    const durationBox = document.createElement("div")
    mh_addPlaceText(durationBox, "small", "", "Estimated time")
    const minutes = Math.round(seconds / 60)
    mh_addPlaceText(durationBox, "strong", "", minutes >= 60 ? Math.floor(minutes / 60) + " hr " + minutes % 60 + " min" : minutes + " min")
    summary.append(distanceBox, durationBox)
    panel.appendChild(summary)

    const stops = document.createElement("div")
    stops.className = "mh_routeAddresses"
    if (route.legs.length) {
        mh_addPlaceText(stops, "p", "mh_routeStart", route.legs[0].start_address)
        route.legs.forEach(leg => mh_addPlaceText(stops, "p", "mh_routeEnd", leg.end_address))
    }
    panel.appendChild(stops)

    // Google route warnings and attribution must remain visible.
    const warnings = route.warnings || []
    warnings.forEach(warning => {
        mh_addPlaceText(panel, "p", "mh_routeWarning", mh_routeText(warning))
    })

    route.legs.forEach((leg, index) => {
        const details = document.createElement("details")
        details.className = "mh_routeLeg"
        details.open = index === 0

        const heading = document.createElement("summary")
        heading.textContent = route.legs.length === 1 ? "Turn-by-turn directions" : "Leg " + (index + 1) + " · " + (leg.distance ? leg.distance.text : "")
        details.appendChild(heading)

        const steps = document.createElement("ol")
        steps.className = "mh_routeSteps"
        const legSteps = leg.steps || []
        legSteps.forEach(step => {
            const li = document.createElement("li")
            const words = document.createElement("div")
            mh_addPlaceText(words, "p", "mh_stepInstruction", mh_routeText(step.instructions))
            if (step.transit) {
                const line = step.transit.line || {}
                const transit = [line.short_name || line.name, step.transit.headsign].filter(Boolean).join(" · ")
                mh_addPlaceText(words, "small", "mh_stepTransit", transit)
            }
            mh_addPlaceText(words, "small", "mh_stepDuration", step.duration ? step.duration.text : "")
            li.appendChild(words)
            mh_addPlaceText(li, "span", "mh_stepDistance", step.distance ? step.distance.text : "")
            steps.appendChild(li)
        })
        details.appendChild(steps)
        panel.appendChild(details)
    })
    mh_addPlaceText(panel, "p", "mh_routeCopyright", mh_routeText(route.copyrights))
}

function mh_updateRouteInputsAfterDrag()
{
    const directions = mh_directionsRenderer.getDirections()
    if (!directions || !directions.routes[0]) return
    // Keep what the visitor typed. Resolved addresses appear in the directions panel.
    mh_renderDirections(directions)
}

function mh_toggleDirectionsPanel() {
    const isHidden = mh_dom.directions.style.display === "none"
    mh_dom.directions.style.display = isHidden ? "block" : "none"
    mh_dom.toggleDirections.textContent = isHidden ? "Hide directions" : "Show directions"
}

// ========== Travel Tools ==========

async function mh_fetchJson(url, options = {}, timeoutMs = 6500)
{
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), timeoutMs)
    try {
        const response = await fetch(url, { ...options, signal: controller.signal, cache: "no-store" })
        if (!response.ok) throw new Error("HTTP " + response.status)
        return await response.json()
    } finally {
        clearTimeout(timeout)
    }
}

// ECB reference rates published on 17 December 2026.
// Used only if neither online exchange-rate service responds.
const mh_referenceRates = { EUR: 1, USD: 1.0711, CAD: 1.5465, MXN: 21.2684 }

async function mh_convertCurrency()
{
    mh_clearError(mh_dom.currencyError)
    mh_dom.currencyResult.textContent = ""
    mh_dom.currencySource.textContent = ""
    const amount = Number(mh_dom.currencyAmount.value)
    if (!Number.isFinite(amount) || amount <= 0) {
        mh_showError(mh_dom.currencyError, "Enter an amount greater than zero.")
        return
    }
    const [from, to] = mh_dom.currencyPair.value.split("-")
    const button = mh_dom.currencyForm.querySelector('button[type="submit"]')
    button.disabled = true
    mh_dom.currencyResult.textContent = "Converting..."

    let rate = 0
    let source = ""
    try {
        try {
            // Frankfurter supplies the unit exchange rate; multiply by the amount.
            const data = await mh_fetchJson("https://api.frankfurter.dev/v1/latest?base=" + from + "&symbols=" + to)
            rate = Number(data.rates && data.rates[to])
            if (!(rate > 0) || !Number.isFinite(rate)) throw new Error("Invalid rate")
            source = ""
        } catch (error) {
            try {
                const data = await mh_fetchJson("https://open.er-api.com/v6/latest/" + from)
                rate = Number(data.rates && data.rates[to])
                if (data.result !== "success" || !(rate > 0) || !Number.isFinite(rate)) throw new Error("Invalid rate")
                source = "ExchangeRate-API · " + new Date(data.time_last_update_unix * 1000).toLocaleDateString("en-IE")
                mh_dom.currencySource.textContent = source + " · "
                const link = document.createElement("a")
                link.href = "https://www.exchangerate-api.com"
                link.textContent = "Rate provider"
                link.target = "_blank"
                link.rel = "noopener noreferrer"
                mh_dom.currencySource.appendChild(link)
            } catch (error) {
                rate = mh_referenceRates[to] / mh_referenceRates[from]
                source = "Offline ECB reference rate · 17 Dec 2026 (not a live rate)"
            }
        }
        if (!Number.isFinite(rate) || rate <= 0) throw new Error("Rate unavailable")
        const result = amount * rate
        mh_dom.currencyResult.textContent = amount.toFixed(2) + " " + from + " = " + result.toFixed(2) + " " + to
        if (!mh_dom.currencySource.textContent) mh_dom.currencySource.textContent = source
    } catch (error) {
        mh_dom.currencyResult.textContent = ""
        mh_showError(mh_dom.currencyError, "Exchange rate unavailable.")
    } finally {
        button.disabled = false
    }
}

// Common travel phrases are included so basic requests work without internet.
const mh_phrasebook = {
    "hello": ["Hola", "Bonjour"],
    "hi": ["Hola", "Salut"],
    "good morning": ["Buenos días", "Bonjour"],
    "good evening": ["Buenas tardes", "Bonsoir"],
    "goodbye": ["Adiós", "Au revoir"],
    "please": ["Por favor", "S’il vous plaît"],
    "thank you": ["Gracias", "Merci"],
    "thanks": ["Gracias", "Merci"],
    "yes": ["Sí", "Oui"],
    "no": ["No", "Non"],
    "excuse me": ["Disculpe", "Excusez-moi"],
    "i am sorry": ["Lo siento", "Je suis désolé(e)"],
    "where is the stadium": ["¿Dónde está el estadio?", "Où est le stade ?"],
    "where is the hotel": ["¿Dónde está el hotel?", "Où est l’hôtel ?"],
    "where is the airport": ["¿Dónde está el aeropuerto?", "Où est l’aéroport ?"],
    "where is the nearest train station": ["¿Dónde está la estación de tren más cercana?", "Où est la gare la plus proche ?"],
    "how much is it": ["¿Cuánto cuesta?", "Combien ça coûte ?"],
    "how much does it cost": ["¿Cuánto cuesta?", "Combien ça coûte ?"],
    "i need a taxi": ["Necesito un taxi", "J’ai besoin d’un taxi"],
    "i need help": ["Necesito ayuda", "J’ai besoin d’aide"],
    "do you speak english": ["¿Habla inglés?", "Parlez-vous anglais ?"],
    "where is the bathroom": ["¿Dónde está el baño?", "Où sont les toilettes ?"],
    "the bill please": ["La cuenta, por favor", "L’addition, s’il vous plaît"]
}

function mh_validTranslation(value)
{
    return typeof value === "string" && value.trim() !== "" &&
        !/^(test\s*value|undefined|null|translation not found)[.!]?$/i.test(value.trim()) &&
        !/MYMEMORY WARNING|QUERY LENGTH LIMIT|YOU USED ALL AVAILABLE|INVALID LANGUAGE/i.test(value)
}

async function mh_translateText()
{
    mh_clearError(mh_dom.translateError)
    mh_dom.translateResult.textContent = ""
    mh_dom.translateSource.textContent = ""
    const value = mh_dom.translateText.value.trim()
    const language = mh_dom.translateLanguage.value
    if (!value) {
        mh_showError(mh_dom.translateError, "Enter text to translate.")
        return
    }
    const button = mh_dom.translateForm.querySelector('button[type="submit"]')
    button.disabled = true
    const normal = value.toLowerCase().replace(/[?!.,]+$/, "").trim().replace(/\s+/g, " ")
    const phrase = mh_phrasebook[normal]
    mh_dom.translateResult.textContent = "Translating..."
    try {
        // Google Cloud Translation Basic v2 — same verified key as Google Maps.
        // POST sends the text in the body and keeps the key out of the request URL.
        try {
            const data = await mh_fetchJson("https://translation.googleapis.com/language/translate/v2", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": mh_googleApiKey
                },
                body: JSON.stringify({
                    q: value,
                    source: "en",
                    target: language,
                    format: "text"
                })
            }, 12000)
            const translated = data.data.translations[0].translatedText
            if (!mh_validTranslation(translated)) throw new Error("No valid translation")
            const decoded = document.createElement("textarea")
            decoded.innerHTML = translated
            mh_dom.translateResult.textContent = decoded.value
            const attribution = document.createElement("a")
            attribution.href = "https://translate.google.com/"
            attribution.textContent = "Powered by Google Translate"
            attribution.target = "_blank"
            attribution.rel = "noopener noreferrer"
            mh_dom.translateSource.appendChild(attribution)
            return
        } catch (error) {
            // If Google is temporarily unavailable, use a verified local phrase or
            // the browser translator. Never present these as Google results.
        }

        if (phrase) {
            mh_dom.translateResult.textContent = phrase[language === "es" ? 0 : 1]
            mh_dom.translateSource.textContent = "Travel phrasebook · Google Translate unavailable"
            return
        }

        if ("Translator" in window) {
            try {
                const options = { sourceLanguage: "en", targetLanguage: language }
                const availability = await window.Translator.availability(options)
                if (availability === "available" || availability === "downloadable" || availability === "downloading") {
                    const translator = await window.Translator.create(options)
                    try {
                        const translated = await translator.translate(value)
                        if (mh_validTranslation(translated)) {
                            mh_dom.translateResult.textContent = translated
                            mh_dom.translateSource.textContent = "Browser translation · Google Translate unavailable"
                            return
                        }
                    } finally {
                        translator.destroy()
                    }
                }
            } catch (error) {
                // A browser translation model is not supported on every device.
            }
        }

        throw new Error("Translation unavailable")
    } catch (error) {
        mh_dom.translateResult.textContent = ""
        mh_showError(mh_dom.translateError, "Google Translate is unavailable. Check your internet connection and Google Cloud Translation API settings.")
    } finally {
        button.disabled = false
    }
}

function mh_showError(element, message) {
    element.textContent = message
}

function mh_clearError(element) {
    element.textContent = ""
}

function mh_registerServiceWorker() {
    if (location.protocol !== "file:" && "serviceWorker" in navigator) {
        navigator.serviceWorker.register("sw.js").catch(() => {})
    }
}
