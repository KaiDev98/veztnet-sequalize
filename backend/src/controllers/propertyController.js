const propertyService = require('../services/propertyService');
const { Property, PropertyImage, Investment, Notification, User } = require('../models');
const { Op }      = require('sequelize');
const sequelize   = require('../config/db');
const { ethers }  = require('ethers');

// ─── Blockchain helpers ───────────────────────────────────────────────────────
const FUNDING_ABI = [
  "function registerProperty(string propertyId, address owner, uint256 fundingTarget, uint256 totalTokens) external",
  "function withdrawFunds(string propertyId) external",
  "function properties(string) external view returns (string,address,uint256,uint256,uint256,uint256,bool,bool,uint256)",
];

const getAdminSigner = () => {
  const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
  return new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY, provider);
};

const getFundingContract = () => {
  const signer = getAdminSigner();
  return new ethers.Contract(process.env.FUNDING_CONTRACT_ADDRESS, FUNDING_ABI, signer);
};

const registerPropertyOnChain = async (property) => {
  try {
    if (!process.env.FUNDING_CONTRACT_ADDRESS || !process.env.DEPLOYER_PRIVATE_KEY) {
      console.warn('[Chain] ENV tidak lengkap, skip register on-chain');
      return null;
    }
    if (!property.owner?.walletAddress) {
      console.warn('[Chain] Owner belum punya wallet, skip register on-chain');
      return null;
    }

    const contract     = getFundingContract();
    const fundingInWei = ethers.parseEther(
      (property.fundingTarget / 1_000_000).toFixed(6)
    );

    const tx = await contract.registerProperty(
      property.id,
      property.owner.walletAddress,
      fundingInWei,
      property.totalTokens
    );

    await tx.wait(1);
    console.log(`[Chain] Property ${property.id} registered. TX: ${tx.hash}`);
    return tx.hash;
  } catch (err) {
    console.error('[registerPropertyOnChain]', err.message);
    return null;
  }
};

// ─── GET /api/properties ──────────────────────────────────────────────────────
const getAllProperties = async (req, res) => {
  try {
    const { search, category, status, page = 1, limit = 50 } = req.query;

    const where = {};

    if (status && status !== 'ALL') where.status = status;

    // ✅ Prisma: { contains, mode: 'insensitive' } → Sequelize: { [Op.iLike]: '%x%' }
    if (category) where.category = { [Op.iLike]: `%${category}%` };
    if (search) {
      where[Op.or] = [
        { title:       { [Op.iLike]: `%${search}%` } },
        { location:    { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    // ✅ Prisma: findMany + skip/take → Sequelize: findAll + offset/limit
    const { count: total, rows: properties } = await Property.findAndCountAll({
      where,
      include: [
  { model: PropertyImage, as: 'images',      attributes: ['url'], limit: 1 },
  { model: Investment,    as: 'investments', attributes: ['id', 'tokenAmount', 'totalPaid'] },
  { model: User,          as: 'owner',       attributes: ['id', 'fullName'] },
  ],
      order:  [['createdAt', 'DESC']],
      offset,
      limit:  parseInt(limit),
      distinct: true, // ✅ penting agar count tidak dobel karena include
    });

    return res.status(200).json({
      status: 'success',
      data:   properties,
      meta: {
        total,
        page:       parseInt(page),
        limit:      parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('[getAllProperties]', error);
    return res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// ─── GET /api/properties/:id ──────────────────────────────────────────────────
const getPropertyById = async (req, res) => {
  try {
    const { id } = req.params;
    const property = await propertyService.findById(id);

    if (!property) {
      return res.status(404).json({ status: 'error', message: 'Properti tidak ditemukan' });
    }

    return res.status(200).json({ status: 'success', data: property });
  } catch (error) {
    console.error('[getPropertyById]', error);
    return res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// ─── POST /api/properties ─────────────────────────────────────────────────────
const createProperty = async (req, res) => {
  try {
    const {
      title, description, location, category,
      fundingTarget, tokenPrice, totalTokens, ipfsLegalDoc,
    } = req.body;

    if (!title || !description || !location || !category || !fundingTarget || !tokenPrice || !totalTokens) {
      return res.status(400).json({ status: 'error', message: 'Semua field wajib diisi' });
    }

    const property = await propertyService.create({
      ownerId:       req.user.id,
      title,
      description,
      location,
      category,
      fundingTarget: parseFloat(fundingTarget),
      tokenPrice:    parseFloat(tokenPrice),
      totalTokens:   parseInt(totalTokens),
      ipfsLegalDoc,
    });

    return res.status(201).json({
      status:  'success',
      message: 'Proposal properti berhasil diajukan, menunggu verifikasi admin',
      data:    property,
    });
  } catch (error) {
    console.error('[createProperty]', error);
    return res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// ─── PATCH /api/properties/:id/status ────────────────────────────────────────
const updatePropertyStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, contractAddress } = req.body;

    const allowed = ['ACTIVE', 'REJECTED', 'FUNDED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        status:  'error',
        message: `Status tidak valid. Pilih: ${allowed.join(', ')}`,
      });
    }

    const property = await propertyService.findById(id);
    if (!property) {
      return res.status(404).json({ status: 'error', message: 'Properti tidak ditemukan' });
    }

    const updated = await propertyService.updateStatus(id, status, contractAddress);

    if (status === 'ACTIVE') {
      const txHash = await registerPropertyOnChain(updated);
      if (txHash) {
        // ✅ Prisma: update({ where, data }) → Sequelize: update(data, { where })
        await Property.update(
          { contractAddress: process.env.FUNDING_CONTRACT_ADDRESS },
          { where: { id } }
        );
        console.log(`[Chain] Property ${id} registered on-chain. TX: ${txHash}`);
      }
    }

    return res.status(200).json({
      status:  'success',
      message: `Status properti diubah menjadi ${status}`,
      data:    updated,
    });
  } catch (error) {
    console.error('[updatePropertyStatus]', error);
    return res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// ─── PATCH /api/properties/:id/claim ─────────────────────────────────────────
const claimFunds = async (req, res) => {
  try {
    const { id } = req.params;
    const { txHash, walletAddress, amount } = req.body;

    if (!txHash || !walletAddress) {
      return res.status(400).json({ status: 'error', message: 'txHash dan walletAddress wajib diisi' });
    }

    const property = await propertyService.findById(id);
    if (!property) {
      return res.status(404).json({ status: 'error', message: 'Properti tidak ditemukan' });
    }
    if (property.ownerId !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'Akses ditolak' });
    }
    if (property.isClaimed) {
      return res.status(409).json({ status: 'error', message: 'Dana sudah pernah diklaim' });
    }

    try {
      const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
      const receipt  = await provider.getTransactionReceipt(txHash);
      if (!receipt || receipt.status !== 1) {
        return res.status(400).json({
          status:  'error',
          message: 'Transaksi blockchain tidak valid atau belum confirmed',
        });
      }
    } catch (chainErr) {
      console.warn('[claimFunds] Tidak bisa verifikasi TX on-chain:', chainErr.message);
    }

    await Property.update(
      { isClaimed: true, claimedAt: new Date(), claimedTxHash: txHash },
      { where: { id } }
    );
    const updated = await Property.findByPk(id);

    // ✅ Prisma: notification.create → Sequelize: Notification.create
    await Notification.create({
      userId:  req.user.id,
      type:    'PAYMENT',
      title:   'Dana Berhasil Diklaim! 🎉',
      message: `Dana properti ${property.title} sebesar Rp ${(amount ?? 0).toLocaleString('id-ID')} telah berhasil ditarik ke wallet kamu.`,
    });

    return res.status(200).json({
      status:  'success',
      message: 'Klaim dana berhasil dicatat',
      data:    updated,
    });
  } catch (error) {
    console.error('[claimFunds]', error);
    return res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// ─── GET /api/properties/my-listings ─────────────────────────────────────────
const getMyListings = async (req, res) => {
  try {
    const properties = await propertyService.findByOwner(req.user.id);
    return res.status(200).json({ status: 'success', data: properties });
  } catch (error) {
    console.error('[getMyListings]', error);
    return res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// ─── POST /api/properties/:id/images ─────────────────────────────────────────
const uploadPropertyImages = async (req, res) => {
  try {
    const { id }   = req.params;
    const { urls } = req.body;

    if (!urls || !Array.isArray(urls) || urls.length === 0) {
      return res.status(400).json({
        status:  'error',
        message: 'Field "urls" wajib diisi berupa array URL gambar',
      });
    }

    const property = await propertyService.findById(id);
    if (!property) {
      return res.status(404).json({ status: 'error', message: 'Properti tidak ditemukan' });
    }
    if (property.ownerId !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'Akses ditolak' });
    }

    // ✅ Prisma: createMany → Sequelize: bulkCreate
    await PropertyImage.bulkCreate(
      urls.map((url) => ({ propertyId: id, url }))
    );

    const savedImages = await PropertyImage.findAll({ where: { propertyId: id } });

    return res.status(201).json({
      status:  'success',
      message: `${urls.length} gambar berhasil diupload`,
      data:    savedImages,
    });
  } catch (error) {
    console.error('[uploadPropertyImages]', error);
    return res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// ─── DELETE /api/properties/:id/images/:imageId ───────────────────────────────
const deletePropertyImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;

    const property = await propertyService.findById(id);
    if (!property) {
      return res.status(404).json({ status: 'error', message: 'Properti tidak ditemukan' });
    }
    if (property.ownerId !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'Akses ditolak' });
    }

    // ✅ Prisma: delete({ where: { id } }) → Sequelize: destroy({ where: { id } })
    await PropertyImage.destroy({ where: { id: imageId } });

    return res.status(200).json({ status: 'success', message: 'Gambar berhasil dihapus' });
  } catch (error) {
    console.error('[deletePropertyImage]', error);
    return res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

// ─── POST /api/properties/:id/invest ─────────────────────────────────────────
const investProperty = async (req, res) => {
  try {
    const { id }                            = req.params;
    const { amount, tokens, walletAddress } = req.body;

    if (!amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ status: 'error', message: 'Jumlah investasi tidak valid' });
    }
    if (!tokens || parseFloat(tokens) <= 0) {
      return res.status(400).json({ status: 'error', message: 'Jumlah token tidak valid' });
    }
    if (!walletAddress) {
      return res.status(400).json({ status: 'error', message: 'Wallet address wajib diisi' });
    }

    const property = await Property.findByPk(id);
    if (!property) {
      return res.status(404).json({ status: 'error', message: 'Properti tidak ditemukan' });
    }
    if (property.status !== 'ACTIVE') {
      return res.status(400).json({
        status:  'error',
        message: `Properti tidak dapat diinvestasikan (status: ${property.status})`,
      });
    }

    const tokenAmount = Math.floor(parseFloat(tokens));
    const totalPaid   = parseFloat(amount);

    if (tokenAmount < 1) {
      return res.status(400).json({
        status:  'error',
        message: `Minimal pembelian adalah 1 token (Rp ${property.tokenPrice.toLocaleString('id-ID')})`,
      });
    }

    // ✅ Prisma: investment.aggregate({ _sum }) → Sequelize: sum()
    const soldTokens      = (await Investment.sum('tokenAmount', { where: { propertyId: id } })) ?? 0;
    const availableTokens = property.totalTokens - soldTokens;

    if (tokenAmount > availableTokens) {
      return res.status(400).json({
        status:  'error',
        message: `Token tidak mencukupi. Tersisa: ${availableTokens} token`,
      });
    }

    const txHash = ethers.keccak256(
      ethers.toUtf8Bytes(`invest:${req.user.id}:${id}:${Date.now()}`)
    );

    // ✅ Prisma: $transaction → Sequelize: sequelize.transaction()
    const investment = await sequelize.transaction(async (t) => {
      const inv = await Investment.create({
        investorId:  req.user.id,
        propertyId:  id,
        tokenAmount,
        totalPaid,
        txHash,
      }, { transaction: t });

      await Property.update(
        { currentFunding: sequelize.literal(`"currentFunding" + ${totalPaid}`) },
        { where: { id }, transaction: t }
      );

      return inv;
    });

    // Cek apakah funding 100% setelah transaksi
    const updatedProp = await Property.findByPk(id);
    if (
      updatedProp.fundingTarget > 0 &&
      updatedProp.currentFunding >= updatedProp.fundingTarget &&
      updatedProp.status === 'ACTIVE'
    ) {
      await Property.update({ status: 'FUNDED' }, { where: { id } });
      console.log(`[invest] Property ${id} FULLY FUNDED`);
    }

    await Notification.create({
      userId:  req.user.id,
      type:    'PAYMENT',
      title:   'Investasi Berhasil! 🎉',
      message: `Kamu berhasil membeli ${tokenAmount} token properti "${property.title}" senilai Rp ${totalPaid.toLocaleString('id-ID')}.`,
    });

    console.log(`[invest] User ${req.user.id} | Property ${id} | ${tokenAmount} token | Rp ${totalPaid} | TX: ${txHash}`);

    return res.status(201).json({
      status:  'success',
      message: `Investasi berhasil! Kamu mendapatkan ${tokenAmount} token.`,
      data: {
        ...investment.toJSON(), // ✅ Sequelize: gunakan .toJSON() saat spread object
        txHash,
        propertyTitle: property.title,
      },
    });
  } catch (error) {
    console.error('[investProperty]', error);
    return res.status(500).json({ status: 'error', message: 'Internal server error' });
  }
};

module.exports = {
  getAllProperties,
  getPropertyById,
  createProperty,
  updatePropertyStatus,
  claimFunds,
  getMyListings,
  uploadPropertyImages,
  deletePropertyImage,
  investProperty,
};