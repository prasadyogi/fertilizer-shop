# Update Database Schema for Barcode Support

The database schema has been updated to include barcode support for products. Follow these steps to update your database:

## Step 1: Push Schema Changes

```bash
npm run db:push
```

This will add the `barcode` field to the Product table.

## Step 2: Restart Development Server

```bash
npm run dev
```

## What's New

### Database Changes
- Added `barcode` field to Product model (optional, unique)

### Features Added
1. **Barcode Scanner Component** - Modal dialog for scanning/entering barcodes
2. **Product Management** - Added barcode field to product forms
3. **Sales Page** - "Scan Barcode" button to quickly find products
4. **API Enhancement** - Search products by barcode via `/api/products?barcode=XXX`

## How to Use Barcode Scanning

### For Products Page:
1. When adding/editing a product, enter the barcode in the "Barcode" field
2. You can use a USB barcode scanner device that types directly into input fields

### For Sales Page:
1. Click the "Scan Barcode" button
2. Use "Manual Entry" mode with your USB barcode scanner
3. The product will be automatically found and selected
4. Complete the quantity and payment details

## USB Barcode Scanner Setup

Most USB barcode scanners work as keyboard emulators:
1. Plug in your USB barcode scanner
2. Point it at a barcode and press the trigger
3. The barcode number will be typed automatically into the focused input field

## Tips

- Barcodes must be unique across all products
- Existing products can work without barcodes
- You can manually enter barcodes if you don't have a scanner
- The barcode field accepts any alphanumeric string

