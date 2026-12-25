#!/usr/bin/env python3
"""Lock the footguns that already showed up in this repo.

Each check fails on the pre-fix tree and passes once the fix is in place.
`--self-test` replays the historical snippet for every check and expects a
failure, then replays the fixed form and expects a pass.

Usage:
  python3 scripts/check-garden.py
  python3 scripts/check-garden.py --root /path/to/tree
  python3 scripts/check-garden.py --self-test
"""
import importlib.util
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

WHY_TOKENS = (
    "preserves",
    "subdirectory",
    "fallback",
    "without",
    "existed",
    "differs",
    "deleting",
    "airside",
    "hotlink",
    "offline",
)

SORT_PREDICATE = "sorted { $0.rating > $1.rating }"
SCHEME_PATH = "LayoverBuddy.xcodeproj/xcshareddata/xcschemes/LayoverBuddy.xcscheme"
BUILD_PATH = "build/LayoverBuddy.app"
USERDATA_PATH = "LayoverBuddy.xcodeproj/xcuserdata/user.xcuserdatad"
PYCACHE_PATH = "scripts/__pycache__/check-garden.cpython-312.pyc"
WEB_SEED_LINK = "web/data/seed_restaurants.json"
WEB_IMAGE_LINK = "web/public/restaurants"
IOS_SEED = "LayoverBuddy/Resources/seed_restaurants.json"
IOS_IMAGES = "LayoverBuddy/Resources/RestaurantImages"
WEB_SEED_TARGET = "../../LayoverBuddy/Resources/seed_restaurants.json"
WEB_IMAGE_TARGET = "../../LayoverBuddy/Resources/RestaurantImages"


def swift_files(root):
    base = root / "LayoverBuddy"
    if not base.is_dir():
        return []
    return sorted(p for p in base.rglob("*.swift") if p.is_file())


def read_swift(root):
    files = []
    for path in swift_files(root):
        files.append((path.relative_to(root).as_posix(), path.read_text()))
    return files


def web_source_files(root):
    base = root / "web"
    if not base.is_dir():
        return []
    files = []
    for path in sorted(base.rglob("*")):
        if not path.is_file():
            continue
        if path.suffix not in {".ts", ".tsx", ".js", ".mjs"}:
            continue
        if "node_modules" in path.parts or ".next" in path.parts:
            continue
        if path.name == "next-env.d.ts":
            continue
        files.append(path)
    return files


def read_web(root):
    files = []
    for path in web_source_files(root):
        files.append((path.relative_to(root).as_posix(), path.read_text()))
    return files


def rel(root, path):
    return path.relative_to(root).as_posix()


def strip_nested_blocks(block):
    """Keep only the direct body of a brace block, dropping nested braces."""
    out = []
    depth = 0
    for ch in block:
        if ch == "{":
            depth += 1
            if depth == 1:
                out.append(ch)
            continue
        if ch == "}":
            if depth == 1:
                out.append(ch)
            depth = max(0, depth - 1)
            continue
        if depth == 1:
            out.append(ch)
    return "".join(out)


def brace_block(text, open_index):
    depth = 0
    for i in range(open_index, len(text)):
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
            if depth == 0:
                return text[open_index : i + 1]
    return text[open_index:]


def noop_actors(text):
    found = []
    for match in re.finditer(r"\bactor\s+(\w+)\s*\{", text):
        block = brace_block(text, match.end() - 1)
        direct = strip_nested_blocks(block)
        has_instance = False
        for line in direct.splitlines():
            if re.match(
                r"\s*(?:(?:public|private|fileprivate|internal|open)\s+)*"
                r"(?:static\s+)?(?:var|let|func)\b",
                line,
            ) and not re.search(r"\bstatic\b", line):
                has_instance = True
        if not has_instance:
            found.append(match.group(1))
    return found


def expected_featured(restaurants):
    """Independent copy of the editor's-pick rule: highest rating, seed order."""
    by_airport = {}
    for restaurant in restaurants:
        by_airport.setdefault(restaurant["airportCode"], []).append(restaurant)
    picks = []
    for code in sorted(by_airport):
        ordered = sorted(
            enumerate(by_airport[code]),
            key=lambda item: (-item[1]["rating"], item[0]),
        )
        picks.append(ordered[0][1]["id"])
    return picks


def load_featured_function(script_path):
    spec = importlib.util.spec_from_file_location("restaurant_images_under_test", script_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.featured_restaurants


def ignored(root, path):
    result = subprocess.run(
        ["git", "-C", str(root), "check-ignore", "-q", "--", path],
        capture_output=True,
        text=True,
    )
    if result.returncode not in (0, 1):
        raise RuntimeError(result.stderr.strip() or "git check-ignore failed")
    return result.returncode == 0


def number_text(value):
    if value == int(value):
        return str(int(value))
    return str(value)


def constant(text, name):
    match = re.search(rf"static let {name} = ([0-9]+(?:\.[0-9]+)?)", text)
    if not match:
        return None
    return float(match.group(1))


# --- checks -----------------------------------------------------------------

def check_noop_actor(root):
    problems = []
    for path, text in read_swift(root):
        for name in noop_actors(text):
            problems.append(f"{path}: actor {name} has no instance state, so the actor does nothing")
    return problems


def check_swallowed_try(root):
    problems = []
    for path, text in read_swift(root):
        for line_no, line in enumerate(text.splitlines(), 1):
            if "try?" in line:
                problems.append(f"{path}:{line_no}: swallowed error (`try?`)")
    return problems


def check_seed_failure(root):
    problems = []
    saw_loader = False
    for path, text in read_swift(root):
        if "SeedLoader" in text or 'forResource: "seed_restaurants"' in text:
            saw_loader = True
        match = re.search(r'forResource: "seed_restaurants"([\s\S]{0,250})', text)
        if match and "throw" not in match.group(1):
            problems.append(f"{path}: a missing seed file returns success instead of throwing")
    if not saw_loader and (root / "LayoverBuddy").is_dir():
        problems.append("seed loader no longer guards the bundled JSON")
    return problems


def check_price_coercion(root):
    problems = []
    for path, text in read_swift(root):
        if "?? .moderate" in text:
            problems.append(f"{path}: unknown price tiers are coerced to .moderate")
    for path, text in read_web(root):
        if "function priceLabel" in text and re.search(
            r"default:\s*return \"\$60\+\"", text
        ):
            problems.append(
                f"{path}: unknown price tiers are coerced to $60+; "
                "switch on PriceRange and handle case 4"
            )
    return problems


def check_weekday_parallel(root):
    problems = []
    for path, text in read_swift(root):
        if '["Sun", "Mon"' in text:
            problems.append(f"{path}: weekday names are a parallel array indexed by a raw int")
        if "subscript(safe" in text:
            problems.append(f"{path}: safe subscript papers over an untyped index")
    for path, text in read_web(root):
        if (
            '["Sun", "Mon"' in text
            or "['Sun', 'Mon'" in text
            or "DAY_NAMES[dayIndex]" in text
        ):
            problems.append(f"{path}: weekday names are a parallel array indexed by a raw int")
    return problems


def check_missing_hours_open(root):
    problems = []
    for path, text in read_swift(root):
        if re.search(r"isOpenNow[\s\S]{0,400}return true", text):
            problems.append(f"{path}: a restaurant with no hours today is treated as open")
    for path, text in read_web(root):
        if re.search(r"isOpenAt[\s\S]{0,400}if \(!hours\) return true", text):
            problems.append(f"{path}: a restaurant with no hours today is treated as open")
    return problems


def check_hours_window(root):
    problems = []
    saw = False
    for path, text in read_swift(root):
        if "func isOpen" not in text:
            continue
        saw = True
        if "openMinutes == closeMinutes" not in text:
            problems.append(
                f"{path}: isOpen treats a closed-all-day window as a normal range "
                "and does not wrap past midnight"
            )
    if not saw:
        problems.append("DayHours.isOpen is missing")
    for path, text in read_web(root):
        if "function isOpenAt" not in text:
            continue
        if "openMinutes === closeMinutes" not in text:
            problems.append(
                f"{path}: isOpenAt treats a closed-all-day window as a normal range "
                "and does not wrap past midnight"
            )
        if "nowMinutes >= openMinutes || nowMinutes < closeMinutes" not in text:
            problems.append(f"{path}: isOpenAt does not wrap a close that is earlier than the open")
    return problems


def check_parallel_places(root):
    problems = []
    for path, text in read_swift(root):
        if all(token in text for token in ("var attractions", "var foodDrink", "var parks")):
            problems.append(f"{path}: place categories are parallel stored arrays")
        if "async let attractions" in text:
            problems.append(f"{path}: category searches are named one by one, so a new case is skipped")
    return problems


def check_places_swallow(root):
    problems = []
    for path, text in read_swift(root):
        if re.search(r"catch\s*(\([^)]*\))?\s*\{[^}]*\breturn\s*\[\]", text, re.S):
            problems.append(f"{path}: a failed place search returns [] and looks like an empty neighborhood")
    return problems


def check_mile_factor(root):
    count = 0
    where = []
    for path, text in read_swift(root):
        hits = text.count("1609.34")
        if hits:
            count += hits
            where.append(f"{path} ({hits})")
    if count != 1:
        detail = ", ".join(where) if where else "nowhere"
        return [f"statute-mile factor 1609.34 appears {count} times ({detail}); keep a single Miles.meters"]
    return []


def check_radius_source(root):
    problems = []
    for path, text in read_swift(root):
        for line_no, line in enumerate(text.splitlines(), 1):
            if re.search(r'"[^"\n]*\bwithin \d+(?:\.\d+)? miles', line):
                problems.append(f"{path}:{line_no}: hotel radius is hardcoded in a string")
    hotel = root / "LayoverBuddy/Domain/Services/HotelSearchService.swift"
    places = root / "LayoverBuddy/Domain/Services/PlacesService.swift"
    readme = root / "README.md"
    if not hotel.is_file() or not places.is_file() or not readme.is_file():
        problems.append("radius check is missing HotelSearchService, PlacesService, or README")
        return problems
    hotel_text = hotel.read_text()
    places_text = places.read_text()
    readme_text = readme.read_text()
    hotel_miles = constant(hotel_text, "searchRadiusMiles")
    place_miles = constant(places_text, "searchRadiusMiles")
    max_results = constant(hotel_text, "maxResults")
    per_category = constant(places_text, "maxResultsPerCategory")
    phrases = []
    if hotel_miles is not None:
        phrases.append(f"within {number_text(hotel_miles)} miles")
        phrases.append(f"{number_text(hotel_miles)}-mile hotel")
    if place_miles is not None:
        phrases.append(f"{number_text(place_miles)}-mile places")
    if max_results is not None:
        phrases.append(f"capped at {number_text(max_results)}")
    if per_category is not None:
        phrases.append(f"up to {number_text(per_category)} per group")
    for phrase in phrases:
        if phrase not in readme_text:
            problems.append(f"README is missing `{phrase}`, so the docs drifted from the service constants")
    if hotel_miles is None or place_miles is None or max_results is None or per_category is None:
        problems.append("a search radius or result cap constant was removed")
    if web_present(root):
        stay_page = root / "web/app/stay/page.tsx"
        stay_lib = root / "web/lib/stay.ts"
        if stay_page.is_file():
            for line_no, line in enumerate(stay_page.read_text().splitlines(), 1):
                if re.search(r"within \d+(?:\.\d+)? miles", line):
                    problems.append(f"web/app/stay/page.tsx:{line_no}: hotel radius is hardcoded in a string")
        if not stay_lib.is_file():
            problems.append("web/lib/stay.ts is missing, so the stay page cannot share the iOS hotel radius")
        else:
            match = re.search(
                r"HOTEL_SEARCH_RADIUS_MILES\s*=\s*([0-9]+(?:\.[0-9]+)?)",
                stay_lib.read_text(),
            )
            if not match:
                problems.append("web/lib/stay.ts is missing HOTEL_SEARCH_RADIUS_MILES")
            elif hotel_miles is not None and float(match.group(1)) != hotel_miles:
                problems.append(
                    "web HOTEL_SEARCH_RADIUS_MILES drifted from HotelSearchService.searchRadiusMiles"
                )
        if stay_page.is_file() and "HOTEL_SEARCH_RADIUS_MILES" not in stay_page.read_text():
            problems.append("web stay page does not read HOTEL_SEARCH_RADIUS_MILES")
    return problems


def check_random_identity(root):
    problems = []
    for path, text in read_swift(root):
        if "let id = UUID()" in text:
            problems.append(f"{path}: Identifiable id is a random UUID, so the value is never equal to itself across searches")
    return problems


def check_dedupe_key(root):
    count = sum(text.count('%.4f') for _, text in read_swift(root))
    if count != 2:
        return [f"coordinate dedupe format %.4f appears {count} times; it belongs only in mapItemKey"]
    return []


def check_layover_thresholds(root):
    problems = []
    for path, text in read_swift(root):
        hits = len(re.findall(r"layoverMinutes\s*<", text))
        if hits:
            problems.append(
                f"{path}: layover thresholds are repeated {hits} times; use LayoverWindow"
            )
    return problems


def check_gate_prefix(root):
    problems = []
    blob = "\n".join(text for _, text in read_swift(root))
    if "hasPrefix($0.shortName" in blob:
        problems.append("gate matching uses hasPrefix on the short name, so T12 selects terminal T1")
    if "departingGate" in blob and r"code.contains(where: \.isNumber)" not in blob:
        problems.append("gate matching lost the digit-boundary check")
    web_blob = "\n".join(text for _, text in read_web(root))
    if "function gateMatches" in web_blob or "function terminalMatchingGate" in web_blob:
        if "gate.startsWith(code)" in web_blob and '[...code].some((ch) => ch >= "0" && ch <= "9")' not in web_blob:
            problems.append(
                "web gate matching uses startsWith on the short name, so T12 selects terminal T1"
            )
        if '[...code].some((ch) => ch >= "0" && ch <= "9")' not in web_blob:
            problems.append("web gate matching lost the digit-boundary check")
    return problems


def check_gitignore(root):
    problems = []
    git_dir = root / ".git"
    if not git_dir.exists():
        problems.append("not a git checkout, so gitignore behavior cannot be checked")
        return problems
    if ignored(root, SCHEME_PATH):
        problems.append(f"{SCHEME_PATH} is gitignored, so a shared Xcode scheme cannot be committed")
    if not ignored(root, BUILD_PATH):
        problems.append(f"{BUILD_PATH} is not gitignored")
    if not ignored(root, USERDATA_PATH):
        problems.append(f"{USERDATA_PATH} is not gitignored")
    if not ignored(root, PYCACHE_PATH):
        problems.append(f"{PYCACHE_PATH} is not gitignored")
    return problems


def check_featured_ids(root):
    problems = []
    script = root / "scripts/check-restaurant-images.py"
    discover = root / "LayoverBuddy/Features/Discover/DiscoverView.swift"
    if not script.is_file():
        return ["scripts/check-restaurant-images.py is missing"]
    script_text = script.read_text()
    if re.search(r"FEATURED_IDS\s*=", script_text):
        problems.append("editor's picks are a hardcoded FEATURED_IDS set that can drift from the rating sort")
    if not discover.is_file() or SORT_PREDICATE not in discover.read_text():
        problems.append("DiscoverView no longer uses a stable rating sort, so the image check cannot mirror it")
    if "def featured_restaurants" not in script_text:
        if "FEATURED_IDS" not in script_text:
            problems.append("image check no longer derives editor's picks from the seed")
        return problems
    seed_path = root / "LayoverBuddy/Resources/seed_restaurants.json"
    if not seed_path.is_file():
        problems.append("seed_restaurants.json is missing")
        return problems
    restaurants = json.loads(seed_path.read_text())
    got = [item["id"] for item in load_featured_function(script)(restaurants)]
    expect = expected_featured(restaurants)
    if got != expect:
        problems.append(f"featured_restaurants drifted from the stable rating sort: {got} != {expect}")
    return problems


def restating_comment_problems(path, text, allow_mark):
    problems = []
    for line_no, line in enumerate(text.splitlines(), 1):
        if not re.match(r"\s*//(?!/)", line):
            continue
        if re.search(r"\S.*//", line) and not line.strip().startswith("//"):
            continue
        comment = re.sub(r"^\s*//\s*", "", line).strip()
        if allow_mark and comment.startswith("MARK:"):
            continue
        lowered = comment.lower()
        if any(token in lowered for token in WHY_TOKENS):
            continue
        problems.append(f"{path}:{line_no}: comment restates the next line (`{comment}`)")
    return problems


def check_restating_comments(root):
    problems = []
    for path, text in read_swift(root):
        problems.extend(restating_comment_problems(path, text, allow_mark=True))
    for path, text in read_web(root):
        problems.extend(restating_comment_problems(path, text, allow_mark=False))
    return problems


def check_readme_typo(root):
    readme = root / "README.md"
    if not readme.is_file():
        return ["README.md is missing"]
    if "te color set" in readme.read_text():
        return ["README architecture tree says `te color set`"]
    return []


def web_present(root):
    return (root / "web" / "package.json").is_file()


def link_target(path):
    if not path.is_symlink():
        return None
    return Path(path.readlink()).as_posix()


def check_web_ci(root):
    if not web_present(root):
        return []
    workflow = root / ".github/workflows/checks.yml"
    if not workflow.is_file():
        return ["garden CI workflow is missing, so the web app is not linted or built"]
    text = workflow.read_text()
    problems = []
    if "npm run lint" not in text:
        problems.append("garden CI does not run `npm run lint` in web/")
    if "npm run build" not in text:
        problems.append("garden CI does not run `npm run build` in web/")
    return problems


def check_web_seed_cast(root):
    problems = []
    for path, text in read_web(root):
        if re.search(r"\bas Restaurant\[\]", text) or re.search(r"seed as Restaurant", text):
            problems.append(
                f"{path}: seed JSON is asserted as Restaurant[] instead of parsed; "
                "unknown price tiers would slip through"
            )
    return problems


def check_web_lint_suppressions(root):
    problems = []
    for path, text in read_web(root):
        for line_no, line in enumerate(text.splitlines(), 1):
            if "eslint-disable" in line:
                problems.append(
                    f"{path}:{line_no}: lint suppression hides a Next.js image warning; "
                    "use next/image for local seed files"
                )
    return problems


def check_web_resource_copies(root):
    if not web_present(root):
        return []
    problems = []
    seed = root / WEB_SEED_LINK
    images = root / WEB_IMAGE_LINK
    ios_seed = root / IOS_SEED
    ios_images = root / IOS_IMAGES
    if not ios_seed.is_file():
        problems.append(f"{IOS_SEED} is missing, so the web seed cannot point at it")
    if not ios_images.is_dir():
        problems.append(f"{IOS_IMAGES} is missing, so the web images cannot point at it")
    seed_target = link_target(seed)
    if seed_target != WEB_SEED_TARGET:
        if seed.is_file() and not seed.is_symlink():
            problems.append(
                f"{WEB_SEED_LINK} is a second copy of the iOS seed; "
                f"replace it with a symlink to {WEB_SEED_TARGET}"
            )
        else:
            problems.append(
                f"{WEB_SEED_LINK} must be a symlink to {WEB_SEED_TARGET}"
            )
    elif seed.resolve() != ios_seed.resolve():
        problems.append(f"{WEB_SEED_LINK} does not resolve to {IOS_SEED}")
    image_target = link_target(images)
    if image_target != WEB_IMAGE_TARGET:
        if images.is_dir() and not images.is_symlink():
            problems.append(
                f"{WEB_IMAGE_LINK} is a second copy of the iOS restaurant images; "
                f"replace it with a symlink to {WEB_IMAGE_TARGET}"
            )
        else:
            problems.append(
                f"{WEB_IMAGE_LINK} must be a symlink to {WEB_IMAGE_TARGET}"
            )
    elif images.resolve() != ios_images.resolve():
        problems.append(f"{WEB_IMAGE_LINK} does not resolve to {IOS_IMAGES}")
    config = root / "web" / "next.config.ts"
    if config.is_file():
        text = config.read_text()
        if "root:" not in text or ".." not in text:
            problems.append(
                "web/next.config.ts must set turbopack.root to the repo root "
                "so the seed symlink outside web/ can resolve"
            )
    elif web_present(root):
        problems.append("web/next.config.ts is missing")
    return problems


RULES = [
    ("noop_actor", check_noop_actor),
    ("swallowed_try", check_swallowed_try),
    ("seed_failure_returns", check_seed_failure),
    ("price_coercion", check_price_coercion),
    ("weekday_parallel_array", check_weekday_parallel),
    ("missing_hours_assume_open", check_missing_hours_open),
    ("hours_window", check_hours_window),
    ("parallel_place_buckets", check_parallel_places),
    ("places_error_swallowed", check_places_swallow),
    ("mile_factor", check_mile_factor),
    ("radius_single_source", check_radius_source),
    ("random_identity", check_random_identity),
    ("dedupe_key", check_dedupe_key),
    ("layover_thresholds", check_layover_thresholds),
    ("gate_prefix", check_gate_prefix),
    ("gitignore", check_gitignore),
    ("featured_ids", check_featured_ids),
    ("restating_comments", check_restating_comments),
    ("readme_typo", check_readme_typo),
    ("web_resource_copies", check_web_resource_copies),
    ("web_lint_suppressions", check_web_lint_suppressions),
    ("web_seed_cast", check_web_seed_cast),
    ("web_ci", check_web_ci),
]


def scan(root):
    found = []
    for name, check in RULES:
        for problem in check(root):
            found.append((name, problem))
    return found


# --- self-test fixtures -----------------------------------------------------

def write(root, relative, text):
    path = root / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)


def git_init(root):
    subprocess.run(["git", "init", "-q"], cwd=root, check=True)


HISTORICAL = {
    "noop_actor": {
        "LayoverBuddy/Seed.swift": "actor SeedLoader {\n    static func loadSync() throws {}\n}\n",
    },
    "swallowed_try": {
        "LayoverBuddy/App.swift": "try? modelContext.save()\n",
    },
    "seed_failure_returns": {
        "LayoverBuddy/Seed.swift": (
            'guard let url = Bundle.main.url(forResource: "seed_restaurants", withExtension: "json") else {\n'
            '    print("missing")\n'
            "    return\n"
            "}\n"
        ),
    },
    "price_coercion": {
        "LayoverBuddy/Seed.swift": "priceRange: PriceRange(rawValue: priceRange) ?? .moderate,\n",
        "web/lib/hours.ts": (
            "export function priceLabel(priceRange: number): string {\n"
            "  switch (priceRange) {\n"
            "    default:\n"
            '      return "$60+";\n'
            "  }\n"
            "}\n"
        ),
    },
    "weekday_parallel_array": {
        "LayoverBuddy/Detail.swift": (
            '["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][safe: index]\n'
            "subscript(safe index: Int) -> Element? { nil }\n"
        ),
        "web/lib/hours.ts": (
            'const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];\n'
            "return DAY_NAMES[dayIndex] ?? \"Day\";\n"
        ),
    },
    "missing_hours_assume_open": {
        "LayoverBuddy/Restaurant.swift": (
            "var isOpenNow: Bool {\n"
            "    guard let todayHours = openingHours.first(where: { $0.dayIndex == weekday }) else { return true }\n"
            "    return todayHours.isOpen(at: now)\n"
            "}\n"
        ),
        "web/lib/hours.ts": (
            "export function isOpenAt(restaurant, date) {\n"
            "  const hours = restaurant.openingHours.find((item) => item.dayIndex === today);\n"
            "  if (!hours) return true;\n"
            "}\n"
        ),
    },
    "hours_window": {
        "LayoverBuddy/Restaurant.swift": (
            "func isOpen(at date: Date) -> Bool {\n"
            "    return nowMinutes >= openMinutes && nowMinutes < closeMinutes\n"
            "}\n"
        ),
        "web/lib/hours.ts": (
            "export function isOpenAt(restaurant, date) {\n"
            "  return nowMinutes >= openMinutes && nowMinutes < closeMinutes;\n"
            "}\n"
        ),
    },
    "parallel_place_buckets": {
        "LayoverBuddy/Place.swift": "var attractions: [Place] = []\nvar foodDrink: [Place] = []\nvar parks: [Place] = []\n",
        "LayoverBuddy/Places.swift": "async let attractions = searchCategory(.attractions, around: hotel)\n",
    },
    "places_error_swallowed": {
        "LayoverBuddy/Places.swift": "do {\n    try await search()\n} catch {\n    return []\n}\n",
    },
    "mile_factor": {
        "LayoverBuddy/Hotel.swift": "let a = 1609.34\nlet b = 1609.34\n",
    },
    "random_identity": {
        "LayoverBuddy/Hotel.swift": "let id = UUID()\n",
    },
    "dedupe_key": {
        "LayoverBuddy/Search.swift": 'let a = String(format: "%.4f", lat)\nlet b = String(format: "%.4f", lon)\nlet c = String(format: "%.4f", lat)\nlet d = String(format: "%.4f", lon)\n',
    },
    "layover_thresholds": {
        "LayoverBuddy/MyFlight.swift": "if layoverMinutes < 30 {}\nif layoverMinutes < 60 {}\n",
    },
    "gate_prefix": {
        "LayoverBuddy/MyFlight.swift": "let departingGate = \"\"\nif gate.hasPrefix($0.shortName.uppercased()) {}\n",
        "web/lib/airports.ts": (
            "function gateMatches(code, gate) {\n"
            "  return gate.startsWith(code);\n"
            "}\n"
            "export function terminalMatchingGate() {}\n"
        ),
    },
    "restating_comments": {
        "LayoverBuddy/Detail.swift": "// Hero\nheroSection\n",
        "web/lib/flight.ts": "// Return false\nreturn false;\n",
    },
    "readme_typo": {
        "README.md": "AppIcon + te color set\n",
    },
    "web_lint_suppressions": {
        "web/components/RestaurantCard.tsx": (
            "// eslint-disable-next-line @next/next/no-img-element\n"
            '<img src={logo} alt="" />\n'
        ),
    },
    "web_seed_cast": {
        "web/lib/restaurants.ts": "export const restaurants = seed as Restaurant[];\n",
    },
    "web_ci": {
        "web/package.json": '{"name":"web"}\n',
        ".github/workflows/checks.yml": "jobs:\n  garden:\n    steps:\n      - run: python3 scripts/check-garden.py\n",
    },
}

FIXED = {
    "noop_actor": {
        "LayoverBuddy/Seed.swift": "enum SeedLoader {\n    static func loadSync() throws {}\n}\n",
    },
    "swallowed_try": {
        "LayoverBuddy/App.swift": "try modelContext.save()\n",
    },
    "seed_failure_returns": {
        "LayoverBuddy/Seed.swift": (
            'guard let url = Bundle.main.url(forResource: "seed_restaurants", withExtension: "json") else {\n'
            "    throw SeedLoadError.missingResource\n"
            "}\n"
        ),
    },
    "price_coercion": {
        "LayoverBuddy/Seed.swift": "priceRange: priceRange,\n",
        "web/lib/hours.ts": (
            "export function priceLabel(priceRange: PriceRange): string {\n"
            "  switch (priceRange) {\n"
            '    case 4: return "$60+";\n'
            "  }\n"
            "}\n"
        ),
    },
    "weekday_parallel_array": {
        "LayoverBuddy/Detail.swift": "Weekday(rawValue: index)?.shortName ?? \"—\"\n",
        "web/lib/hours.ts": (
            "const WEEKDAY_SHORT: Record<Weekday, string> = { 0: \"Sun\", 1: \"Mon\" };\n"
            "return isWeekday(dayIndex) ? WEEKDAY_SHORT[dayIndex] : \"—\";\n"
        ),
    },
    "missing_hours_assume_open": {
        "LayoverBuddy/Restaurant.swift": (
            "var isOpenNow: Bool {\n"
            "    guard let today = Weekday(rawValue: weekday) else { return false }\n"
            "    return today.isOpen\n"
            "}\n"
        ),
        "web/lib/hours.ts": (
            "export function isOpenAt(restaurant, date) {\n"
            "  const hours = restaurant.openingHours.find((item) => item.dayIndex === today);\n"
            "  if (!hours) return false;\n"
            "}\n"
        ),
    },
    "hours_window": {
        "LayoverBuddy/Restaurant.swift": (
            "func isOpen(at date: Date) -> Bool {\n"
            "    if openMinutes == closeMinutes { return false }\n"
            "    if closeMinutes > openMinutes {\n"
            "        return nowMinutes >= openMinutes && nowMinutes < closeMinutes\n"
            "    }\n"
            "    return nowMinutes >= openMinutes || nowMinutes < closeMinutes\n"
            "}\n"
        ),
        "web/lib/hours.ts": (
            "export function isOpenAt(restaurant, date) {\n"
            "  if (openMinutes === closeMinutes) return false;\n"
            "  if (closeMinutes > openMinutes) {\n"
            "    return nowMinutes >= openMinutes && nowMinutes < closeMinutes;\n"
            "  }\n"
            "  return nowMinutes >= openMinutes || nowMinutes < closeMinutes;\n"
            "}\n"
        ),
    },
    "parallel_place_buckets": {
        "LayoverBuddy/Place.swift": "private var grouped: [PlaceCategory: [Place]] = [:]\n",
        "LayoverBuddy/Places.swift": "for category in PlaceCategory.allCases {\n    group.addTask { await search(category) }\n}\n",
    },
    "places_error_swallowed": {
        "LayoverBuddy/Places.swift": "let response = try await MKLocalSearch(request: request).start()\n",
    },
    "mile_factor": {
        "LayoverBuddy/Hotel.swift": "static let meters = 1609.34\n",
    },
    "random_identity": {
        "LayoverBuddy/Hotel.swift": "var id: String { mapItemKey(name: name, latitude: latitude, longitude: longitude) }\n",
    },
    "dedupe_key": {
        "LayoverBuddy/Hotel.swift": 'let lat = String(format: "%.4f", latitude)\nlet lon = String(format: "%.4f", longitude)\n',
    },
    "layover_thresholds": {
        "LayoverBuddy/MyFlight.swift": "switch minutes {\ncase ..<30: self = .veryTight\ncase ..<60: self = .quickBite\n}\n",
    },
    "gate_prefix": {
        "LayoverBuddy/Airport.swift": (
            "let departingGate = raw\n"
            "func gateMatches(_ code: String, gate: String) -> Bool {\n"
            "    if code.contains(where: \\.isNumber) { return false }\n"
            "    return gate.hasPrefix(code)\n"
            "}\n"
        ),
        "web/lib/airports.ts": (
            "function gateMatches(code, gate) {\n"
            "  if (!gate.startsWith(code)) return false;\n"
            '  if ([...code].some((ch) => ch >= "0" && ch <= "9")) {\n'
            "    return false;\n"
            "  }\n"
            "  return true;\n"
            "}\n"
            "export function terminalMatchingGate() {}\n"
        ),
    },
    "restating_comments": {
        "LayoverBuddy/Images.swift": "// Folder reference preserves the subdirectory in the bundle.\n",
        "web/lib/flight.ts": "/** ORD T5 is recorded on the airport note; re-security still follows hasConnectedTerminals. */\n",
    },
    "readme_typo": {
        "README.md": "AppIcon and color sets\n",
    },
    "web_lint_suppressions": {
        "web/components/RestaurantCard.tsx": (
            '<Image src={logo} alt="" fill sizes="80px" />\n'
        ),
    },
    "web_seed_cast": {
        "web/lib/restaurants.ts": "export const restaurants = parseRestaurants(seed);\n",
    },
    "web_ci": {
        "web/package.json": '{"name":"web"}\n',
        ".github/workflows/checks.yml": (
            "jobs:\n  garden:\n    steps:\n"
            "      - run: npm run lint\n"
            "      - run: npm run build\n"
        ),
    },
}


def materialize(root, files):
    for relative, text in files.items():
        write(root, relative, text)


def write_radius(root, historical):
    miles = "9.0" if historical else "5.0"
    places = "3.0"
    write(
        root,
        "LayoverBuddy/Domain/Services/HotelSearchService.swift",
        f"enum HotelSearchService {{\n    static let searchRadiusMiles = {miles}\n    static let maxResults = 20\n}}\n",
    )
    write(
        root,
        "LayoverBuddy/Domain/Services/PlacesService.swift",
        "enum PlacesService {\n    static let searchRadiusMiles = 3.0\n    static let maxResultsPerCategory = 5\n}\n",
    )
    if historical:
        write(
            root,
            "LayoverBuddy/Features/Hotels/HotelListView.swift",
            'Text("no hotels within 5 miles")\n',
        )
        write(root, "README.md", "hotels within 5 miles\n")
        write(root, "web/package.json", '{"name":"web"}\n')
        write(
            root,
            "web/app/stay/page.tsx",
            "The iOS app finds hotels within 5 miles of the airport.\n",
        )
    else:
        write(
            root,
            "LayoverBuddy/Features/Hotels/HotelListView.swift",
            '"no hotels within \\(Int(HotelSearchService.searchRadiusMiles)) miles"\n',
        )
        hotel_label = number_text(float(miles))
        place_label = number_text(float(places))
        write(
            root,
            "README.md",
            (
                f"within {hotel_label} miles\n"
                f"{hotel_label}-mile hotel\n"
                f"{place_label}-mile places\n"
                "capped at 20\n"
                "up to 5 per group\n"
            ),
        )
        write(root, "web/package.json", '{"name":"web"}\n')
        write(
            root,
            "web/lib/stay.ts",
            f"export const HOTEL_SEARCH_RADIUS_MILES = {miles};\n",
        )
        write(
            root,
            "web/app/stay/page.tsx",
            "hotels within {HOTEL_SEARCH_RADIUS_MILES} miles\n",
        )


def write_gitignore(root, historical):
    git_init(root)
    if historical:
        text = "*.xcscheme\n!default.xcscheme\nxcuserdata/\n"
    else:
        text = "build/\nxcuserdata/\n__pycache__/\n"
    write(root, ".gitignore", text)


def write_featured(root, historical):
    if historical:
        write(
            root,
            "scripts/check-restaurant-images.py",
            'FEATURED_IDS = {\n    "den-bar-dough",\n}\n',
        )
    else:
        write(
            root,
            "scripts/check-restaurant-images.py",
            (
                "def featured_restaurants(restaurants):\n"
                "    by_airport = {}\n"
                "    for restaurant in restaurants:\n"
                '        by_airport.setdefault(restaurant["airportCode"], []).append(restaurant)\n'
                "    picks = []\n"
                "    for code in sorted(by_airport):\n"
                "        ordered = sorted(\n"
                "            enumerate(by_airport[code]),\n"
                '            key=lambda item: (-item[1]["rating"], item[0]),\n'
                "        )\n"
                "        picks.append(ordered[0][1])\n"
                "    return picks\n"
            ),
        )
        write(
            root,
            "LayoverBuddy/Resources/seed_restaurants.json",
            json.dumps(
                [
                    {"id": "den-williams-graham", "airportCode": "DEN", "rating": 4.7},
                    {"id": "den-bar-dough", "airportCode": "DEN", "rating": 4.7},
                ]
            ),
        )
    write(
        root,
        "LayoverBuddy/Features/Discover/DiscoverView.swift",
        f"return list.{SORT_PREDICATE}\n",
    )


def write_web_resources(root, historical):
    write(root, "web/package.json", '{"name":"web"}\n')
    write(root, IOS_SEED, "[]\n")
    image_dir = root / IOS_IMAGES
    image_dir.mkdir(parents=True, exist_ok=True)
    (image_dir / "logo.png").write_bytes(b"png")
    if historical:
        write(root, WEB_SEED_LINK, "[]\n")
        write(root, f"{WEB_IMAGE_LINK}/logo.png", "png")
        write(root, "web/next.config.ts", "const nextConfig = {};\n")
        return
    seed = root / WEB_SEED_LINK
    seed.parent.mkdir(parents=True, exist_ok=True)
    seed.symlink_to(WEB_SEED_TARGET)
    images = root / WEB_IMAGE_LINK
    images.parent.mkdir(parents=True, exist_ok=True)
    images.symlink_to(WEB_IMAGE_TARGET)
    write(
        root,
        "web/next.config.ts",
        'turbopack: { root: path.join(__dirname, "..") }\n',
    )


def self_test():
    failed = False
    checks = dict(RULES)
    for name, _ in RULES:
        bad = Path(tempfile.mkdtemp(prefix=f"garden-bad-{name}-"))
        good = Path(tempfile.mkdtemp(prefix=f"garden-good-{name}-"))
        try:
            if name == "radius_single_source":
                write_radius(bad, historical=True)
                write_radius(good, historical=False)
            elif name == "gitignore":
                write_gitignore(bad, historical=True)
                write_gitignore(good, historical=False)
            elif name == "featured_ids":
                write_featured(bad, historical=True)
                write_featured(good, historical=False)
            elif name == "web_resource_copies":
                write_web_resources(bad, historical=True)
                write_web_resources(good, historical=False)
            else:
                materialize(bad, HISTORICAL[name])
                materialize(good, FIXED[name])
            caught = checks[name](bad)
            if not caught:
                print(f"FAIL {name}: historical mistake was not caught")
                failed = True
                continue
            leftover = checks[name](good)
            if leftover:
                print(f"FAIL {name}: fixed form still flagged:")
                for item in leftover:
                    print(f"  {item}")
                failed = True
                continue
            print(f"PASS {name}: {caught[0]}")
        finally:
            shutil.rmtree(bad, ignore_errors=True)
            shutil.rmtree(good, ignore_errors=True)
    return 1 if failed else 0


def main(argv):
    if "--self-test" in argv:
        return self_test()
    root = ROOT
    if "--root" in argv:
        index = argv.index("--root")
        root = Path(argv[index + 1]).resolve()
    problems = scan(root)
    if not problems:
        print(f"garden: clean ({root})")
        return 0
    print(f"garden: {len(problems)} problem(s) in {root}")
    for name, problem in problems:
        print(f"  {name}: {problem}")
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
