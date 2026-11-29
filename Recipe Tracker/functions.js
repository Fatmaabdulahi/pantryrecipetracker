let pantry = new Set(JSON.parse(localStorage.getItem("pantryPlanner_pantry") || "[]"));
let favorites = new Set(JSON.parse(localStorage.getItem("pantryPlanner_favorites") || "[]"));
let recentlyViewed = JSON.parse(localStorage.getItem("pantryPlanner_recents") || "[]");
// Saves current pantry, favorites, and recent recipes to browser localStorage
function saveState() {
    localStorage.setItem("pantryPlanner_pantry", JSON.stringify([...pantry]));
    localStorage.setItem("pantryPlanner_favorites", JSON.stringify([...favorites]));
    localStorage.setItem("pantryPlanner_recents", JSON.stringify(recentlyViewed));
}

/* ==============================
   ingredient extraction
============================== */

// Extracts every unique ingredient from the recipe database
function getAllIngredients() {

    const ingredients = new Set();

    Object.values(recipes).forEach(recipe => {
        recipe.ingredients.forEach(ingredient => {
            ingredients.add(ingredient.trim().toLowerCase());
        });
    });

    return [...ingredients].sort();
}


/* ==============================
   pantry management
============================== */

// Adds an ingredient to the pantry
function addIngredient(ingredient) {

    const normalizedIngredient = ingredient.trim().toLowerCase();

    if (!normalizedIngredient) {
        return false;
    }

    if (pantry.has(normalizedIngredient)) {
        return false;
  }

    pantry.add(normalizedIngredient);
    saveState();

    return true;
}


// Removes an ingredient from the pantry
function removeIngredient(ingredient) {

    const removed = pantry.delete(ingredient.trim().toLowerCase());
    if (removed) saveState();
    return removed;
}


/* ==============================
   recipe availability and filtering
============================== */

// Returns an array of ingredients missing from a recipe
function getMissingIngredients(recipe) {

    return recipe.ingredients.filter(ingredient =>
        !pantry.has(ingredient.trim().toLowerCase())
    );
}


// Returns the number of missing ingredients
function getMissingCount(recipe) {

    return getMissingIngredients(recipe).length;
}


// Checks whether a recipe can be made with the current pantry
function canMakeRecipe(recipe) {

    return getMissingCount(recipe) === 0;
}


/* ==============================
   recipe sorting and filtering
============================== */

// Sorts recipes by missing ingredients.
// When favoritesFirst is enabled, favorites appear before all other recipes.
function sortRecipes(favoritesFirst = false) {

    return Object.values(recipes).sort((a, b) => {

        // Prioritize favorites when the favorites option is enabled
        if (favoritesFirst) {

            const favoriteDifference =
                Number(favorites.has(b.id)) -
                Number(favorites.has(a.id));

            if (favoriteDifference !== 0) {
                return favoriteDifference;
            }
        }

        // Sort recipes by the number of missing ingredients
        const missingDifference =
            getMissingCount(a) - getMissingCount(b);

        // Use alphabetical order when recipes have equal missing counts
        if (missingDifference === 0) {
            return a.name.localeCompare(b.name);
        }

        return missingDifference;
    });
}


/* ==============================
   favorite recipes management
============================== */

function toggleFavorite(recipeId) {

    if (favorites.has(recipeId)) {
        favorites.delete(recipeId);
        saveState();
        return false;
    }

    favorites.add(recipeId);
    saveState();
    return true;
}


// Checks whether a recipe is favorited
function isFavorite(recipeId) {

    return favorites.has(recipeId);
}


/* ==============================
   recent recipes management
============================== */

// Adds a recipe to recently viewed, keeping only the last three
function addToRecents(recipeId) {

    // Remove existing occurrence to prevent duplicates
    recentlyViewed = recentlyViewed.filter(id => id !== recipeId);

    // Add the newly viewed recipe to the beginning
    recentlyViewed.unshift(recipeId);

    // Limit the list to three recipes
    recentlyViewed = recentlyViewed.slice(0, 3);
    saveState();

    return recentlyViewed;
}

// Returns the recipe objects corresponding to recently viewed IDs
function getRecentRecipes() {

    return recentlyViewed
        .map(id => Object.values(recipes).find(recipe => recipe.id === id))
        .filter(recipe => recipe !== undefined);
}
