# WEBCON Custom Burndown

Static GitHub Pages chart for WEBCON burndown data.

## Files

- `index.html` - page shell
- `styles.css` - forest/glass chart styling
- `script.js` - burndown calculation and SVG rendering
- `data/sprints.js` - sprint data and Jira status values
- `assets/forest-background.png` - local forest background image

## Custom Done Rule

Cards count as complete when either condition is true:

```text
status is Closed/Done/Resolved
OR summary contains B.Lite and status is Verified Test or Verified Stage
```

## GitHub Pages

Push these files to a repository and enable GitHub Pages for the branch/folder that contains `index.html`. No build step is required.
