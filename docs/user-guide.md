---
title: User guide
description: Help for viewing, reporting, and routing around temporary road closures.
---

# User guide

The Temporary Road Closures web app lets you view reported closures, submit and
manage reports, and explore routes that take closures into account.

The service is intended as an alternative to editing OpenStreetMap directly,
particularly for short-term interruptions and closures that are unlikely to
reach most data users promptly.

## View closures

Open [the closures map](/closures) to browse reported closures. Pan and zoom
the map to explore an area. Select a closure on the map or in the closure list
to see its details.

Signed-in users can **Confirm** or **Dispute** a closure in its map popup or
selected list entry. Each user has one vote per closure; choosing the other
option changes that vote. You cannot vote on your own report. The displayed
counts are separate from the report's original confidence level.

Closure reports include a description, location, reason, and the period during
which the closure is expected to apply. Treat reports as community-provided
information and check local signs or official notices before travelling.

## Report a closure

You need to be signed in to submit a closure report. Choose **Report Closure**
to open the guided form.

### 1. Describe the closure

- Write a clear description of what is closed and, where useful, include a
  street name or nearby landmark. Descriptions must be at least 10 characters.
- Select the reason for the closure.
- Set a confidence level that reflects how reliable or well-confirmed the
  information is.
- Choose whether the report is for a **Point Closure** or a **Road Segment**:
  - Use a point for a specific location, such as an intersection.
  - Use a road segment for a closure along a stretch of road.
- Select the transport mode affected by the closure.

**Choosing a transport mode:** A closure report has one location geometry.
When using **All Vehicles**, use it when the affected paths for cars, bicycles,
and pedestrians follow the same alignment. If the paths differ—for example,
the road, bike lane, and sidewalk are closed along different alignments—create
separate reports for the affected modes, each with geometry matching its path.
That gives closure-aware routing a better chance of avoiding the correct
segment for each mode.

Routing considers both the report’s transport mode and its closure type when
deciding whether that report affects a route. The mode setting alone does not
make every closure type affect every route.

**Closure status:**

The status set on a report is separate from its start and end times:

- **Active** means the report is confirmed. The list shows it as **Upcoming**
  before its start time, **Active** during its date range, and **Expired**
  after its end time. If you have surveyed the site or otherwise know that it
  will happen, this is the status to use. 
- **Planned** means the closure's details are not yet confirmed. It remains
  planned when its start date passes; edit the report and change its status to
  **Active** when it is confirmed.
- **Cancelled** means the closure will not take place or has been called off;
  **Expired** means it has ended.

Planned and cancelled closures are not shown on the active-closures map layer, even if their
start date has passed.

### 2. Set location and timing

Use the map’s point-selection mode to choose the closure location:

- For a point closure, select one point.
- For a road segment, select at least two points. The app can use those points
  to calculate a road path.

Set the start and end times, provide the source of the information, and—for a
road segment—indicate whether the closure affects traffic in both directions.

### 3. Review and submit

Check the description, reason, location, dates, source, transport mode, and
direction before submitting. If the location or timing is wrong, go back to
the relevant step and correct it.

## Edit or remove your report

Find your report in the closures list and use its edit or delete controls.
You can manage reports you submitted; moderators can also manage reports from
other users. When editing, review the changed information before saving.

## Explore a closure-aware route

Open [closure-aware routing](/closure-aware-routing) and choose **Car**,
**Bicycle**, or **Walking**. Set an origin and destination by searching for an
address or place, entering coordinates in `latitude, longitude` order, or
choosing **Choose on Map** and selecting each point on the map.

Select **Calculate Route** to see a closure-aware route and a direct route for
comparison. The direct route does not account for closures, the closure-aware
route avoids closures the system identifies as affecting the selected mode.
The map displays the direct route as a gray dashed line and the closure-aware
route as a blue line. Review the routes and the closures listed in the sidebar
before travelling.

Routes avoid closures that are active now. To check a route at another time,
for example to test a future closure, set **Departure Time** and calculate the
route again; select **Now** to go back to the current time. The **Test routing**
button, in a closure's map popup or on a selected closure in the closures list,
opens routing with a time during that closure. Upcoming closures are only shown
in the list, not on the map.

### Map legend

- **Red closures:** active and affect the selected travel mode.
- **Green closures:** active but do not affect the selected travel mode.
- **Gray closures:** inactive or expired.
- **Solid blue line:** closure-aware route.
- **Dashed gray line:** direct route without closure avoidance.
- **Green `S` marker / red `D` marker:** route start / destination.

Closure-aware routing coverage for the production service is currently limited
to Europe. Coverage depends on the routing tiles deployeds and other
installations may differ. Routing results are informational only, follow road signs
and local instructions.

## Need more detail?

For the API’s complete, interactive reference, see the
[Swagger UI](https://api.closures.osm.ch/docs). The machine-readable
[OpenAPI schema](https://api.closures.osm.ch/api/v1/openapi.json) is also
available. 

More developer documentation can be found in the github repositories
[docs directory](https://github.com/sosm/temporary-road-closures/tree/master/docs).
