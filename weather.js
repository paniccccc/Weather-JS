let myMap = null;
let baseTileLayer = null;
let tempTileLayer = null;

const weather = {
  apiKey: "54f35f77a14e95f7fb4168476735c3fc",
  lastCity: "Bhubaneswar",

  currentUnit: function () {
    return WeatherStorage.getUnit();
  },

  fetchWeather: function (city) {
    document.querySelector(".weather").classList.add("loading");
    const units = this.currentUnit();
    
    fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=${units}&appid=${this.apiKey}`
    )
      .then((response) => {
        if (!response.ok) {
          alert("City not found.");
          document.querySelector(".weather").classList.remove("loading");
          throw new Error("City not found.");
        }
        return response.json();
      })
      .then((data) => {
        this.displayWeather(data);
        this.fetchForecast(city);
      })
      .catch((error) => console.error("Error fetching weather:", error));
  },

  fetchForecast: function (city) {
    const units = this.currentUnit();
    fetch(
      `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&units=${units}&appid=${this.apiKey}`
    )
      .then((response) => response.json())
      .then((data) => this.displayForecast(data))
      .catch((error) => console.error("Error fetching forecast:", error));
  },

  fetchWeatherByCoords: function (lat, lon) {
    document.querySelector(".weather").classList.add("loading");
    const units = this.currentUnit();

    fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=${units}&appid=${this.apiKey}`
    )
      .then((response) => response.json())
      .then((data) => {
        this.displayWeather(data);
        // Fetch forecast by coords
        fetch(
          `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=${units}&appid=${this.apiKey}`
        )
          .then((response) => response.json())
          .then((forecastData) => this.displayForecast(forecastData));
      })
      .catch((error) => {
        console.error("Error coordinate weather:", error);
        document.querySelector(".weather").classList.remove("loading");
      });
  },

  displayWeather: function (data) {
    const { name } = data;
    const { icon, description, main: condMain } = data.weather[0];
    const { temp, feels_like, humidity, pressure } = data.main;
    const { speed } = data.wind;
    const { lat, lon } = data.coord;

    this.lastCity = name;
    
    // Save to local cache
    WeatherStorage.saveCity(name);
    this.renderRecentSearches();

    const isMetric = this.currentUnit() === "metric";
    const tempSymbol = isMetric ? "°C" : "°F";
    const windSpeedStr = isMetric 
      ? Math.round(speed * 3.6) + " km/h" 
      : Math.round(speed) + " mph";

    // Populate current weather fields
    document.querySelector(".city").innerText = "Weather in " + name;
    document.querySelector(".temp").innerText = Math.round(temp) + " " + tempSymbol;
    document.querySelector(".icon").src = `https://openweathermap.org/img/wn/${icon}.png`;
    document.querySelector(".description").innerText = description;
    
    document.querySelector(".feels-like").innerText = Math.round(feels_like) + tempSymbol;
    document.querySelector(".humidity").innerText = humidity + "%";
    document.querySelector(".wind").innerText = windSpeedStr;
    document.querySelector(".pressure").innerText = pressure + " hPa";

    // Set dynamic body gradient class based on condition category
    const mainCondition = condMain.toLowerCase();
    document.body.className = "";
    
    // Map categories to CSS transitions
    const conditions = ["clear", "clouds", "rain", "drizzle", "thunderstorm", "snow", "mist", "haze"];
    if (conditions.includes(mainCondition)) {
      document.body.classList.add("weather-" + mainCondition);
    } else {
      document.body.classList.add("weather-atmosphere"); // fallback for atmosphere categories
    }

    // Reveal weather container first so Leaflet can read layout heights synchronously
    document.querySelector(".weather").classList.remove("loading");

    // Set dynamic background canvas particles
    WeatherBackground.setEffect(mainCondition);

    // Update map overlays
    this.updateMap(lat, lon);
  },

  displayForecast: function (data) {
    const forecastGrid = document.querySelector("#forecast-grid");
    forecastGrid.innerHTML = "";

    // OpenWeather forecast returns 3-hour lists. Filter to pick roughly midday readings (12:00)
    const middayForecasts = data.list.filter((item) => item.dt_txt.includes("12:00:00"));
    
    // Fallback if list filtered is empty (late queries)
    const listToRender = middayForecasts.length > 0 
      ? middayForecasts.slice(0, 5) 
      : data.list.filter((_, idx) => idx % 8 === 0).slice(0, 5);

    listToRender.forEach((item) => {
      const date = new Date(item.dt * 1000);
      const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
      const temp = Math.round(item.main.temp);
      const icon = item.weather[0].icon;

      const forecastCard = document.createElement("div");
      forecastCard.className = "forecast-item";
      forecastCard.innerHTML = `
        <span class="forecast-day">${dayName}</span>
        <img class="forecast-icon" src="https://openweathermap.org/img/wn/${icon}.png" alt="icon">
        <span class="forecast-temp">${temp}°</span>
      `;
      forecastGrid.appendChild(forecastCard);
    });
  },

  updateMap: function (lat, lon) {
    const isDark = document.documentElement.classList.contains("dark") || 
                   document.body.classList.contains("weather-rain") ||
                   document.body.classList.contains("weather-clouds") ||
                   document.body.classList.contains("weather-thunderstorm");

    if (!myMap) {
      myMap = L.map("weather-map", {
        zoomControl: false,
        attributionControl: false
      });
    }

    // Centering the searched city coordinates
    myMap.setView([lat, lon], 9);

    // Load CartoDB tiles matching the dark/light condition
    const baseTileUrl = isDark
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

    if (baseTileLayer) {
      myMap.removeLayer(baseTileLayer);
    }
    baseTileLayer = L.tileLayer(baseTileUrl, {
      maxZoom: 18
    }).addTo(myMap);

    // OpenWeather temperature heatmap overlay
    if (tempTileLayer) {
      myMap.removeLayer(tempTileLayer);
    }
    tempTileLayer = L.tileLayer(
      `https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=${this.apiKey}`,
      {
        maxZoom: 18,
        opacity: 0.6 // translucent overlay blend
      }
    ).addTo(myMap);

    // Re-draw map sizing after DOM layouts update
    setTimeout(() => {
      myMap.invalidateSize();
    }, 200);
  },

  renderRecentSearches: function () {
    const recentContainer = document.querySelector("#recent-searches");
    recentContainer.innerHTML = "";
    
    const cities = WeatherStorage.getRecentCities();
    if (cities.length === 0) {
      recentContainer.style.display = "none";
      return;
    }
    
    recentContainer.style.display = "flex";
    cities.forEach((city) => {
      const chip = document.createElement("button");
      chip.className = "recent-chip";
      chip.innerText = city;
      chip.addEventListener("click", () => this.fetchWeather(city));
      recentContainer.appendChild(chip);
    });
  },

  search: function () {
    const val = document.querySelector(".search-bar").value;
    if (val.trim() !== "") {
      this.fetchWeather(val);
      document.querySelector(".search-bar").value = "";
    }
  }
};

// Event Listeners
document.querySelector(".search .search-btn").addEventListener("click", () => {
  weather.search();
});

document.querySelector(".search-bar").addEventListener("keyup", (event) => {
  if (event.key === "Enter") {
    weather.search();
  }
});

// Geolocation Trigger
document.querySelector("#geo-btn").addEventListener("click", () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        weather.fetchWeatherByCoords(latitude, longitude);
      },
      (error) => {
        alert("Unable to retrieve your location.");
        console.error("Location error:", error);
      }
    );
  } else {
    alert("Geolocation is not supported by your browser.");
  }
});

// Unit Toggle Actions
document.querySelector("#unit-toggle").addEventListener("click", () => {
  const current = WeatherStorage.getUnit();
  const next = current === "metric" ? "imperial" : "metric";
  WeatherStorage.setUnit(next);
  
  // Update toggle indicator visual active state
  document.querySelector("#unit-c").classList.toggle("active", next === "metric");
  document.querySelector("#unit-f").classList.toggle("active", next === "imperial");
  
  // Refresh current city
  weather.fetchWeather(weather.lastCity);
});

// Initial Startup triggers
window.addEventListener("DOMContentLoaded", () => {
  // Initialize dynamic canvas environmental background
  WeatherBackground.init("bg-canvas");

  // Sync toggle visual indicators with cache state
  const unit = WeatherStorage.getUnit();
  document.querySelector("#unit-c").classList.toggle("active", unit === "metric");
  document.querySelector("#unit-f").classList.toggle("active", unit === "imperial");

  // Load last searched city or default
  const recent = WeatherStorage.getRecentCities();
  const defaultCity = recent.length > 0 ? recent[0] : "Bhubaneswar";
  weather.fetchWeather(defaultCity);
});
