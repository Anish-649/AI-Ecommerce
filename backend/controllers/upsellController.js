import Product from "../models/Product.js";

const MAX_UPSELL_PRICE = 300;

const suggestionRules = {
  electronics: {
    category: "accessories",
    reason: "Useful accessory for your electronics purchase.",
  },

  shoes: {
    category: "accessories",
    reason: "A useful add-on to complement your footwear.",
  },

  bag: {
    category: "accessories",
    reason: "A practical accessory to go with your bag.",
  },

  men: {
    category: "accessories",
    reason: "Complements your selected fashion item.",
  },

  women: {
    category: "accessories",
    reason: "Complements your selected fashion item.",
  },

  home: {
    category: "accessories",
    reason: "A useful item for your home purchase.",
  },

  accessories: {
    category: "electronics",
    reason: "Suggested as a useful companion product.",
  },
};


const getUpsell = async (req, res) => {
  try {

    console.log("🔥 UPSELL API CALLED");

    const { cartItems } = req.body;

    console.log("Cart:", cartItems);


    if (!cartItems || cartItems.length === 0) {
      return res.status(200).json({
        suggestion: null,
        message: "Cart is empty",
      });
    }


    // Last product added to cart

    const lastProduct =
      cartItems[cartItems.length - 1];

    console.log("Last product:", lastProduct);


    const category =
      lastProduct.category.toLowerCase();

    console.log("Category:", category);


    // Get recommendation rule

    const rule =
      suggestionRules[category];

    console.log("Rule:", rule);


    if (!rule) {
      return res.status(200).json({
        suggestion: null,
        message: "No suggestion rule for this category",
      });
    }


    // IDs already in cart

    const cartProductIds =
      cartItems.map((item) => item._id);


    console.log(
      "Cart product IDs:",
      cartProductIds
    );


    // Find recommendation

    const suggestedProduct =
      await Product.findOne({

        category: {
          $regex: new RegExp(
            `^${rule.category}$`,
            "i"
          ),
        },

        _id: {
          $nin: cartProductIds,
        },

        stock: {
          $gt: 0,
        },

        price: {
          $lte: MAX_UPSELL_PRICE,
        },

      });


    console.log(
      "Suggested product:",
      suggestedProduct
    );


    if (!suggestedProduct) {

      return res.status(200).json({

        suggestion: null,

        message:
          "No suitable product found",

      });

    }


    return res.status(200).json({

      suggestion: suggestedProduct,

      reason: rule.reason,

      bounds: {

        maxPrice: MAX_UPSELL_PRICE,

        maxSuggestions: 1,

      },

    });

  } catch (error) {

    console.log(
      "🔥 UPSELL ERROR:",
      error
    );

    return res.status(500).json({

      message:
        "Failed to get recommendation",

    });

  }
};


export { getUpsell };