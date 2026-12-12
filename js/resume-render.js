(function () {
  const data = window.resumeData;
  const unlocked = new Set();
  const collectedItems = new Map();
  const zoneContainer = document.getElementById("resume-zones");
  const fullResume = document.getElementById("full-resume");
  const fullResumeContent = document.getElementById("full-resume-content");

  function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function appendTextList(parent, items) {
    const list = createElement("ul");
    items.forEach(function (item) {
      list.appendChild(createElement("li", "", item));
    });
    parent.appendChild(list);
  }

  function renderUnlocks() {
    zoneContainer.replaceChildren();
    data.zones.forEach(function (zone) {
      const isUnlocked = unlocked.has(zone.id);
      const items = collectedItems.get(zone.id) || [];
      const card = createElement("article", "unlock-card" + (isUnlocked ? " is-unlocked" : ""));
      const head = createElement("div", "unlock-card-head");
      const title = createElement("h3", "", zone.name);
      const statusText = isUnlocked ? "UNLOCKED" : items.length ? "ITEMS / " + items.length : "LOCKED";
      const status = createElement("span", "unlock-status", statusText);
      head.append(title, status);
      card.appendChild(head);

      if (isUnlocked) {
        zone.details.forEach(function (detail) {
          card.appendChild(createElement("p", "", detail));
        });
        if (zone.list.length) appendTextList(card, zone.list);
      } else if (items.length) {
        card.appendChild(createElement("p", "", "Collected resume items:"));
        appendTextList(card, items);
      } else {
        card.appendChild(createElement("p", "", "Collect a resume item in this zone to reveal it here."));
      }
      zoneContainer.appendChild(card);
    });
  }

  function renderFullResume() {
    fullResumeContent.replaceChildren();
    const heading = createElement("h3", "", "Full resume");
    heading.id = "full-resume-heading";
    const grid = createElement("div", "full-resume-grid");

    const education = createElement("section", "full-resume-item");
    education.appendChild(createElement("h3", "", "Education"));
    education.appendChild(createElement("p", "", data.education.institution + " — " + data.education.field));
    education.appendChild(createElement("p", "", data.education.duration + " at " + data.education.previousInstitution + ". " + data.education.qualification + "."));
    grid.appendChild(education);

    const courses = createElement("section", "full-resume-item");
    courses.appendChild(createElement("h3", "", "Step IT Academy courses"));
    data.courseGroups.forEach(function (group) {
      const groupContainer = createElement("div", "resume-course-group");
      groupContainer.appendChild(createElement("h4", "", group.title));
      appendTextList(groupContainer, group.courses);
      courses.appendChild(groupContainer);
    });
    grid.appendChild(courses);

    const interests = createElement("section", "full-resume-item");
    interests.appendChild(createElement("h3", "", "Interests"));
    interests.appendChild(createElement("p", "", "Interested in computers since childhood, especially games."));
    grid.appendChild(interests);

    const projects = createElement("section", "full-resume-item");
    projects.appendChild(createElement("h3", "", "Projects"));
    const projectList = createElement("ul");
    data.projects.forEach(function (project) {
      const item = createElement("li");
      const label = project.status ? project.title + " — " + project.status : project.title;
      item.appendChild(createElement("strong", "", label));
      item.appendChild(document.createTextNode(" — " + project.description));
      projectList.appendChild(item);
    });
    projects.appendChild(projectList);
    grid.appendChild(projects);

    fullResumeContent.append(heading, grid);
    fullResume.hidden = false;
  }

  function unlockZone(zoneId) {
    if (unlocked.has(zoneId)) return false;
    unlocked.add(zoneId);
    renderUnlocks();
    if (unlocked.size === data.zones.length) renderFullResume();
    return true;
  }

  function collectItem(zoneId, item) {
    if (!data.zones.some(function (zone) { return zone.id === zoneId; })) return false;
    const items = collectedItems.get(zoneId) || [];
    if (items.includes(item)) return false;
    items.push(item);
    collectedItems.set(zoneId, items);
    renderUnlocks();
    return true;
  }

  function clearCollectedItems(zoneId) {
    collectedItems.delete(zoneId);
    unlocked.delete(zoneId);
    if (unlocked.size !== data.zones.length) fullResume.hidden = true;
    renderUnlocks();
  }

  function unlockAll() {
    data.zones.forEach(function (zone) {
      unlocked.add(zone.id);
    });
    renderUnlocks();
    renderFullResume();
  }

  renderUnlocks();
  window.ResumeView = {
    unlockZone: unlockZone,
    collectItem: collectItem,
    clearCollectedItems: clearCollectedItems,
    unlockAll: unlockAll,
    get unlockedCount() {
      return unlocked.size;
    },
    get isComplete() {
      return unlocked.size === data.zones.length;
    }
  };
})();
