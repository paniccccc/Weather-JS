const WeatherStorage = {
  getRecentCities: () => {
    try {
      const cities = localStorage.getItem("weather_recent_cities");
      return cities ? JSON.parse(cities) : [];
    } catch (e) {
      return [];
    }
  },
  saveCity: (city) => {
    if (!city || city.trim() === "") return;
    try {
      let cities = WeatherStorage.getRecentCities();
      // Case-insensitive filtering of duplicate searches
      cities = cities.filter(c => c.toLowerCase() !== city.toLowerCase());
      cities.unshift(city.trim());
      // Max capacity of 5 cities
      if (cities.length > 5) {
        cities.pop();
      }
      localStorage.setItem("weather_recent_cities", JSON.stringify(cities));
    } catch (e) {
      console.error("Local storage error:", e);
    }
  },
  getUnit: () => {
    return localStorage.getItem("weather_temp_unit") || "metric";
  },
  setUnit: (unit) => {
    localStorage.setItem("weather_temp_unit", unit);
  }
};
