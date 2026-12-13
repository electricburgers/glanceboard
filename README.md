# glanceboard

A static version of my [Glance](https://github.com/glanceapp/glance) dashboard, hosted on GitHub Pages.

- Edit links in `config.json`, then push. Or use **+ Add link** on the page; those are stored in the browser and don't sync between devices.
- To-dos are stored in the browser, so they don't sync between devices.
- The search box filters services; Enter opens the first match. Type `+ something` to add a task.
- The `192.168.0.13` links only work on the home network.

Preview locally:

    python3 -m http.server 8000
