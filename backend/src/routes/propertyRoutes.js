const express = require('express');
const router  = express.Router();
const { Property } = require('../models');
const {
  getAllProperties,
  getPropertyById,
  createProperty,
  updatePropertyStatus,
  claimFunds,
  getMyListings,
  uploadPropertyImages,
  deletePropertyImage,
  investProperty,
} = require('../controllers/propertyController');
const { protect }   = require('../middlewares/authMiddleware');
const { roleGuard } = require('../middlewares/roleMiddleware');

// ─── Public ───────────────────────────────────────────────────────────────────
router.get('/', getAllProperties);

// ─── Owner — route SPESIFIK harus di atas /:id ───────────────────────────────
router.get('/my-listings',            protect, roleGuard('OWNER'), getMyListings);
router.post('/',                      protect, roleGuard('OWNER'), createProperty);
router.post('/:id/images',            protect, roleGuard('OWNER'), uploadPropertyImages);
router.delete('/:id/images/:imageId', protect, roleGuard('OWNER'), deletePropertyImage);

// ─── PATCH /api/properties/:id/claim — Owner tarik dana ──────────────────────
router.patch('/:id/claim', protect, roleGuard('OWNER'), async (req, res) => {
  try {
    const { id }                            = req.params;
    const { txHash, amount, walletAddress } = req.body;

    // Cek properti milik owner yang sedang login
    const property = await Property.findOne({
      where: { id, ownerId: req.user.id },
    });

    if (!property) {
      return res.status(404).json({
        status:  'error',
        message: 'Properti tidak ditemukan atau bukan milik kamu',
      });
    }

    // Cek sudah pernah diklaim — cegah double claim
    if (property.isClaimed) {
      return res.status(400).json({
        status:  'error',
        message: 'Dana sudah pernah diklaim sebelumnya',
      });
    }

    // Cek eligibility — funding harus >= target
    const isFunded =
      property.status === 'FUNDED' ||
      (property.status === 'ACTIVE' &&
        (property.currentFunding ?? 0) >= (property.fundingTarget ?? 1) &&
        property.fundingTarget > 0);

    if (!isFunded) {
      return res.status(400).json({
        status:  'error',
        message: 'Properti belum memenuhi syarat penarikan (funding belum 100%)',
      });
    }

    // Update properti → tandai sudah diklaim
    await property.update({
      isClaimed:     true,
      claimedAt:     new Date(),
      claimedTxHash: txHash ?? null,
    });

    console.log(`[CLAIM] Property ${id} | Owner: ${req.user.id} | TX: ${txHash} | Amount: ${amount}`);

    return res.json({
      status:  'success',
      message: 'Dana berhasil diklaim',
      data:    property,
    });

  } catch (err) {
    console.error('[properties/claim]', err);
    return res.status(500).json({ status: 'error', message: err.message });
  }
});

// ─── Investor — beli token properti ──────────────────────────────────────────
router.post('/:id/invest', protect, investProperty);

// ─── Admin ────────────────────────────────────────────────────────────────────
router.patch('/:id/status', protect, roleGuard('ADMIN'), updatePropertyStatus);

// ─── Public — HARUS PALING BAWAH ─────────────────────────────────────────────
router.get('/:id', getPropertyById);

module.exports = router;