# World Cup Travel Map 2026

An interactive travel planning application for football fans visiting selected World Cup host cities in Canada, the USA and Mexico.

Developed as a second-year project for the **Full Stack Development** module at Dundalk Institute of Technology (DkIT).


## Features

### Destinations

Explore nine host cities, search for destinations and stadiums, filter by country and view stadium information.

### Interactive Map

Discover stadiums, restaurants, hotels and tourist attractions using an embedded Google Map. Select colour-coded markers to view information, ratings and photographs where available.

### Route Planner

Plan journeys using editable addresses, Google address suggestions and custom stops. Choose driving, walking or public transport and view the route, estimated travel time, distance and directions.

### Travel Tools

Convert between EUR and USD, CAD or MXN, and translate English text into Spanish or French.

## Technologies

- HTML5 and CSS3
- JavaScript
- JSON
- Google Maps, Places and Directions APIs
- Google Cloud Translation API
- Frankfurter API
- Service Workers and Web App Manifest

The application is designed to run in a web browser and be hosted on GitHub Pages.

## Deployment

The application is hosted on GitHub Pages and deployed
directly from the main branch of the GitHub repository.

GitHub Pages serves the HTML, CSS, JavaScript and other
project assets over HTTPS. Users can access the application
directly through a web browser without installing any software.

### Live Demo

[World Cup Travel Map 2026](https://ms-maryna.github.io/world-cup-travel-map/)

## API Security

The Google Maps API key is visible in the browser by design.
To protect it, I configured security restrictions in Google Cloud:

- **Website restrictions:** The API key is restricted to my
  website and local development addresses.
- **API restrictions:** The key can only access the four
  Google APIs used by the application.
- **Daily quotas:** Daily request limits are configured to
  control API usage and reduce unexpected costs.
- **Budget alerts:** Email notifications are enabled to
  monitor spending against the monthly budget.
  
## Author

**Maryna Hordiienko**  
Software Development student  
Dundalk Institute of Technology (DkIT)
