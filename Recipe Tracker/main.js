
document.addEventListener("DOMContentLoaded", () => {

    renderPantry();
    renderIngredientSuggestions();
    renderRecipeList();
    renderRecentRecipes();
    updateFavoriteButton();

});

// Display available ingredients in the dropdown
function renderIngredientSuggestions() {

    const searchInput = document.getElementById("ingredient-search-input");
    const suggestionList = document.getElementById("ingredient-suggestions");
    const addButton = document.getElementById("add-ingredient-button");

    const searchTerm = searchInput.value.trim().toLowerCase();

    suggestionList.innerHTML = "";

    addButton.disabled = true;

    // Only show ingredients that match the search
    const matchingIngredients = getAllIngredients().filter(ingredient =>
        ingredient.includes(searchTerm) && !pantry.has(ingredient)
    );

    matchingIngredients.forEach(ingredient => {

        const listItem = document.createElement("li");
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = ingredient;

        button.addEventListener("click", () => {

            searchInput.value = ingredient;

            // Store the selected ingredient on the input
            searchInput.dataset.selectedIngredient = ingredient;

            suggestionList.hidden = true;
            addButton.disabled = false;

        });

        listItem.appendChild(button);
        suggestionList.appendChild(listItem);

    });

    // Enable Add button automatically if user typed an exact valid ingredient
    const exactMatch = matchingIngredients.includes(searchTerm);
    if (exactMatch) {
        searchInput.dataset.selectedIngredient = searchTerm;
        addButton.disabled = false;
    }

    // Show dropdown when the search field is focused
    suggestionList.hidden = matchingIngredients.length === 0 || exactMatch;
}


// Update suggestions as the user types
document.getElementById("ingredient-search-input")
    .addEventListener("input", event => {

        delete event.target.dataset.selectedIngredient;

        renderIngredientSuggestions();

    });


// Show all available ingredients when the search field is focused
document.getElementById("ingredient-search-input")
    .addEventListener("focus", renderIngredientSuggestions);


// Hide suggestions when clicking elsewhere
document.addEventListener("click", event => {

    const searchContainer = document.querySelector(".ingredient-search");

    if (!searchContainer.contains(event.target)) {
        document.getElementById("ingredient-suggestions").hidden = true;
    }

});

// Add an ingredient using the search input
document.getElementById("add-ingredient-button")
    .addEventListener("click", () => {

        const searchInput = document.getElementById("ingredient-search-input");
        const ingredient = searchInput.value;
        
        if (addIngredient(ingredient)) {

            searchInput.value = "";
            delete searchInput.dataset.selectedIngredient;

            renderPantry();
            renderIngredientSuggestions();
            renderRecipeList();
            refreshSelectedRecipe();
        }

    });


// Allow Enter to add the currently entered ingredient
document.getElementById("ingredient-search-input")
    .addEventListener("keydown", event => {

        if (event.key === "Enter") {
            event.preventDefault();
            document.getElementById("add-ingredient-button").click();
        }

    });


// Display all ingredients currently in the pantry
function renderPantry() {

    const pantryList = document.getElementById("pantry-list");

    pantryList.innerHTML = "";

    [...pantry].sort().forEach(ingredient => {

        const listItem = document.createElement("li");
        const ingredientName = document.createElement("span");
        const removeButton = document.createElement("button");

        ingredientName.textContent = ingredient;

        removeButton.textContent = "Remove";
        removeButton.type = "button";
        removeButton.setAttribute("aria-label", `Remove ${ingredient}`);

        removeButton.addEventListener("click", () => {

            removeIngredient(ingredient);

            renderPantry();
            renderIngredientSuggestions();
            renderRecipeList();
            refreshSelectedRecipe();

        });

        listItem.appendChild(ingredientName);
        listItem.appendChild(removeButton);

        pantryList.appendChild(listItem);

    });

}

let prioritizeFavorites = false;



// Generate and display the sorted recipe list
function renderRecipeList() {

    const recipeList = document.getElementById("recipe-list");
    const recipeCount = document.getElementById("recipe-count");

    const searchInput = document.getElementById("recipe-search-input");
    const searchTerm = searchInput.value.trim().toLowerCase();

    recipeList.innerHTML = "";

    // Sort recipes according to the current favorites setting
    const sortedRecipes = sortRecipes(prioritizeFavorites);

    // Filter recipes by name
    const filteredRecipes = sortedRecipes.filter(recipe =>
        recipe.name.toLowerCase().includes(searchTerm)
    );

    filteredRecipes.forEach(recipe => {

        const missingCount = getMissingCount(recipe);

        const recipeCard = document.createElement("button");
        const recipeName = document.createElement("h3");
        const missingInfo = document.createElement("p");

        recipeCard.type = "button";
        recipeCard.classList.add("recipe-card");

        recipeName.textContent = recipe.name;

        // Add a star symbol to favorited recipes
        if (isFavorite(recipe.id)) {

            const favoriteStar = document.createElement("span");

            favoriteStar.textContent = "★";
            favoriteStar.classList.add("favorite-star");
            favoriteStar.setAttribute("role", "img");
            favoriteStar.setAttribute("aria-label", "Favorited");

            recipeName.appendChild(favoriteStar);
        }

        if (missingCount === 0) {
            missingInfo.textContent = "Ready to cook!";
            missingInfo.classList.add("recipe-ready");
        } else {
            missingInfo.textContent =
                `${missingCount} ingredient${missingCount === 1 ? "" : "s"} missing`;

            missingInfo.classList.add("recipe-missing");
        }

        recipeCard.appendChild(recipeName);
        recipeCard.appendChild(missingInfo);

        // Mark favorited recipes in the list
        if (isFavorite(recipe.id)) {
            recipeCard.classList.add("is-favorite");
        }

        recipeCard.addEventListener("click", () => {
            selectRecipe(recipe.id);
        });

        recipeList.appendChild(recipeCard);

    });

    // Update counts based on the filtered results
    const readyCount = filteredRecipes.filter(canMakeRecipe).length;

    recipeCount.textContent =
        `Recipes: ${filteredRecipes.length} | Ready to cook: ${readyCount}`;

}



// Search recipes and automatically disable favorites mode
document.getElementById("recipe-search-input")
    .addEventListener("input", () => {

        prioritizeFavorites = false;

        document.getElementById("all-recipes-button")
            .classList.add("active");

        document.getElementById("favorites-button")
            .classList.remove("active");

        renderRecipeList();

    });


let selectedRecipeId = null;


// Display the selected recipe and its information
function selectRecipe(recipeId) {

    const recipe = Object.values(recipes).find(
        recipe => recipe.id === recipeId
    );

    if (!recipe) return;

    selectedRecipeId = recipeId;

    addToRecents(recipeId);

    // Update recipe title and description
    document.getElementById("recipe-title").textContent = recipe.name;

    document.getElementById("recipe-description").textContent =
        recipe.description;

    // Update the ingredient checklist
    renderRecipeIngredients(recipe);

    // Update nutritional information
    renderNutrition(recipe);

    // Update the favorite button
    updateFavoriteButton();

    // Update recently viewed recipes
    renderRecentRecipes();

}


// Display ingredients and identify which ones are missing
function renderRecipeIngredients(recipe) {

    const ingredientList =
        document.getElementById("recipe-ingredient-list");

    const ingredientStatus =
        document.getElementById("ingredient-status");

    ingredientList.innerHTML = "";

    const missingCount = getMissingCount(recipe);

    if (missingCount === 0) {
        ingredientStatus.textContent =
            "You have everything needed to make this recipe!";
    } else {
        ingredientStatus.textContent =
            `You are missing ${missingCount} ingredient(s).`;
    }

    recipe.ingredients.forEach(ingredient => {

        const listItem = document.createElement("li");
        const available = pantry.has(ingredient.toLowerCase());

        if (available) {
            listItem.textContent = `✓ ${ingredient}`;
            listItem.classList.add("ingredient-available");
        } else {
            listItem.textContent = `✕ ${ingredient}`;
            listItem.classList.add("ingredient-missing");
        }

        ingredientList.appendChild(listItem);

    });

}


// Refresh the selected recipe's ingredient availability
function refreshSelectedRecipe() {

    if (!selectedRecipeId) return;

    const recipe = Object.values(recipes).find(
        recipe => recipe.id === selectedRecipeId
    );

    if (recipe) {
        renderRecipeIngredients(recipe);
    }
}



// Display nutritional information
function renderNutrition(recipe) {

    const nutritionContainer =
        document.getElementById("nutrition-information");

    nutritionContainer.innerHTML = "";

    Object.entries(recipe.nutrition).forEach(([nutrient, value]) => {

        const nutritionItem = document.createElement("p");

        const formattedNutrient =
            nutrient.charAt(0).toUpperCase() + nutrient.slice(1);

        const unit = nutrient === "calories" ? " kcal" : "g";

        nutritionItem.textContent =
            `${formattedNutrient}: ${value}${unit}`;

        nutritionContainer.appendChild(nutritionItem);

    });

}

// Toggle favorite status for the currently selected recipe
document.getElementById("favorite-toggle")
    .addEventListener("click", () => {

        if (!selectedRecipeId) return;

        toggleFavorite(selectedRecipeId);

        updateFavoriteButton();
        renderRecipeList();

    });


// Update the appearance and label of the favorite button
function updateFavoriteButton() {

    const favoriteButton =
        document.getElementById("favorite-toggle");

    if (!selectedRecipeId) {
        favoriteButton.disabled = true;
        return;
    }

    const favorited = isFavorite(selectedRecipeId);

    favoriteButton.disabled = false;
    favoriteButton.textContent = favorited ? "★" : "☆";

    favoriteButton.setAttribute(
        "aria-label",
        favorited ? "Remove from favorites" : "Add to favorites"
    );

    favoriteButton.setAttribute("aria-pressed", favorited);

};


// Toggle between normal sorting and favorites-first sorting
document.getElementById("favorites-button")
    .addEventListener("click", () => {

        prioritizeFavorites = true;

        document.getElementById("favorites-button")
            .classList.add("active");

        document.getElementById("all-recipes-button")
            .classList.remove("active");

        renderRecipeList();

    });


// Return to normal recipe sorting
document.getElementById("all-recipes-button")
    .addEventListener("click", () => {

        prioritizeFavorites = false;

        document.getElementById("all-recipes-button")
            .classList.add("active");

        document.getElementById("favorites-button")
            .classList.remove("active");

        renderRecipeList();

    });

// Display the three most recently viewed recipes
function renderRecentRecipes() {

    const recentList =
        document.getElementById("recent-recipes-list");

    recentList.innerHTML = "";

    getRecentRecipes().forEach(recipe => {

        const recentButton = document.createElement("button");

        recentButton.type = "button";
        recentButton.textContent = recipe.name;

        recentButton.addEventListener("click", () => {
            selectRecipe(recipe.id);
        });

        recentList.appendChild(recentButton);

    });

}
