# Marketplace sections in Package Manager

The top-level **Create marketplace** button asks for name, unique slug, and
description. Saving displays a persistent card alongside Local B2B and the other
standard cards, even when the new section has no packages. Each card has a
**Create package** button. A package created inside a custom section appears only
inside that section in the admin catalog. Edit, archive, restore, and Show archived
work within custom sections. Existing standard cards retain their behavior.

Sections organize packages; they do not create public product marketplaces.
Packages still require existing marketplace coverage for subscriptions and access.
Custom sections and their packages survive page reloads.

Package and marketplace forms open in a scrollable dialog so the active editor
stays visible. Cancel or close the dialog to return to the cards. Creation buttons
are disabled only while saving. Package creation captures the section ID when
the editor opens, preserving its destination across catalog refreshes.

Included services are editable for both standard and custom packages. All supported
service checkboxes are available; at least one must be selected. Choosing a service
template replaces the initial selection, which can then be customized. Editing
loads saved service choices. Package names and listing limits are editable too;
existing slugs and standard billing terms remain fixed. Catalog reads and new
subscription requests use saved services and limits. Existing subscription
snapshots remain unchanged.
