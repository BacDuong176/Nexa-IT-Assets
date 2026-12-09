import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // ─── Users ──────────────────────────────────────────────────────────────────
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const techPasswordHash  = await bcrypt.hash('IT@123456', 10);

  const admin = await prisma.user.upsert({
    where:  { username: 'admin' },
    update: {},
    create: {
      username:     'admin',
      passwordHash: adminPasswordHash,
      fullName:     'System Administrator',
      role:         'ADMIN',
    },
  });

  const technician = await prisma.user.upsert({
    where:  { username: 'it01' },
    update: {},
    create: {
      username:     'it01',
      passwordHash: techPasswordHash,
      fullName:     'IT Technician 01',
      role:         'TECHNICIAN',
    },
  });

  console.log(`✅ Created users: ${admin.username}, ${technician.username}`);

  // ─── Employees ──────────────────────────────────────────────────────────────
  const employees = await Promise.all([
    prisma.employee.upsert({
      where:  { employeeCode: 'EMP001' },
      update: {},
      create: {
        employeeCode: 'EMP001',
        fullName:     'Alice Johnson',
        email:        'alice.johnson@company.com',
        department:   'IT',
        position:     'Software Engineer',
        status:       'ACTIVE',
      },
    }),
    prisma.employee.upsert({
      where:  { employeeCode: 'EMP002' },
      update: {},
      create: {
        employeeCode: 'EMP002',
        fullName:     'Bob Smith',
        email:        'bob.smith@company.com',
        department:   'Finance',
        position:     'Financial Analyst',
        status:       'ACTIVE',
      },
    }),
    prisma.employee.upsert({
      where:  { employeeCode: 'EMP003' },
      update: {},
      create: {
        employeeCode: 'EMP003',
        fullName:     'Carol White',
        email:        'carol.white@company.com',
        department:   'Marketing',
        position:     'Marketing Manager',
        status:       'ACTIVE',
      },
    }),
    prisma.employee.upsert({
      where:  { employeeCode: 'EMP004' },
      update: {},
      create: {
        employeeCode: 'EMP004',
        fullName:     'David Brown',
        email:        'david.brown@company.com',
        department:   'HR',
        position:     'HR Specialist',
        status:       'ACTIVE',
      },
    }),
    prisma.employee.upsert({
      where:  { employeeCode: 'EMP005' },
      update: {},
      create: {
        employeeCode: 'EMP005',
        fullName:     'Eva Martinez',
        email:        'eva.martinez@company.com',
        department:   'Operations',
        position:     'Operations Coordinator',
        status:       'ON_LEAVE',
      },
    }),
  ]);

  console.log(`✅ Created ${employees.length} employees`);

  // ─── Hardware Assets ─────────────────────────────────────────────────────────
  const assets = await Promise.all([
    prisma.hardwareAsset.upsert({
      where:  { assetTag: 'LT-001' },
      update: {},
      create: {
        assetTag:      'LT-001',
        serialNumber:  'SN-LT-001-2022',
        name:          'Dell Latitude 5520',
        category:      'LAPTOP',
        brand:         'Dell',
        model:         'Latitude 5520',
        specifications: 'Intel Core i7-1165G7, 16GB RAM, 512GB SSD, 15.6" FHD',
        purchaseDate:  new Date('2022-03-15'),
        warrantyExpiry: new Date('2025-03-15'),
        status:        'IN_USE',
        notes:         'Assigned to IT department engineer',
      },
    }),
    prisma.hardwareAsset.upsert({
      where:  { assetTag: 'LT-002' },
      update: {},
      create: {
        assetTag:      'LT-002',
        serialNumber:  'SN-LT-002-2022',
        name:          'HP EliteBook 840 G8',
        category:      'LAPTOP',
        brand:         'HP',
        model:         'EliteBook 840 G8',
        specifications: 'Intel Core i5-1135G7, 8GB RAM, 256GB SSD, 14" FHD',
        purchaseDate:  new Date('2022-06-20'),
        warrantyExpiry: new Date('2025-06-20'),
        status:        'IN_USE',
        notes:         'Assigned to Finance department',
      },
    }),
    prisma.hardwareAsset.upsert({
      where:  { assetTag: 'LT-003' },
      update: {},
      create: {
        assetTag:      'LT-003',
        serialNumber:  'SN-LT-003-2023',
        name:          'Lenovo ThinkPad X1 Carbon',
        category:      'LAPTOP',
        brand:         'Lenovo',
        model:         'ThinkPad X1 Carbon Gen 10',
        specifications: 'Intel Core i7-1260P, 16GB RAM, 1TB SSD, 14" WUXGA',
        purchaseDate:  new Date('2023-01-10'),
        warrantyExpiry: new Date('2026-01-10'),
        status:        'IN_USE',
        notes:         'Assigned to Marketing Manager',
      },
    }),
    prisma.hardwareAsset.upsert({
      where:  { assetTag: 'PC-001' },
      update: {},
      create: {
        assetTag:      'PC-001',
        serialNumber:  'SN-PC-001-2021',
        name:          'Dell OptiPlex 7090',
        category:      'PC',
        brand:         'Dell',
        model:         'OptiPlex 7090',
        specifications: 'Intel Core i7-10700, 32GB RAM, 512GB SSD + 2TB HDD',
        purchaseDate:  new Date('2021-08-05'),
        warrantyExpiry: new Date('2024-08-05'),
        status:        'IN_USE',
        notes:         'HR department desktop',
      },
    }),
    prisma.hardwareAsset.upsert({
      where:  { assetTag: 'PC-002' },
      update: {},
      create: {
        assetTag:      'PC-002',
        serialNumber:  'SN-PC-002-2021',
        name:          'HP ProDesk 600 G6',
        category:      'PC',
        brand:         'HP',
        model:         'ProDesk 600 G6',
        specifications: 'Intel Core i5-10500, 16GB RAM, 256GB SSD',
        purchaseDate:  new Date('2021-09-12'),
        warrantyExpiry: new Date('2024-09-12'),
        status:        'AVAILABLE',
        notes:         'Spare desktop - available for deployment',
      },
    }),
    prisma.hardwareAsset.upsert({
      where:  { assetTag: 'MN-001' },
      update: {},
      create: {
        assetTag:      'MN-001',
        serialNumber:  'SN-MN-001-2022',
        name:          'Dell UltraSharp U2722D',
        category:      'MONITOR',
        brand:         'Dell',
        model:         'UltraSharp U2722D',
        specifications: '27" 4K IPS, USB-C, 60Hz',
        purchaseDate:  new Date('2022-03-15'),
        warrantyExpiry: new Date('2025-03-15'),
        status:        'IN_USE',
        notes:         'Paired with LT-001',
      },
    }),
    prisma.hardwareAsset.upsert({
      where:  { assetTag: 'MN-002' },
      update: {},
      create: {
        assetTag:      'MN-002',
        serialNumber:  'SN-MN-002-2022',
        name:          'LG 24MK430H',
        category:      'MONITOR',
        brand:         'LG',
        model:         '24MK430H',
        specifications: '24" FHD IPS, HDMI, 75Hz',
        purchaseDate:  new Date('2022-07-01'),
        warrantyExpiry: new Date('2025-07-01'),
        status:        'AVAILABLE',
        notes:         'Spare monitor',
      },
    }),
    prisma.hardwareAsset.upsert({
      where:  { assetTag: 'NT-001' },
      update: {},
      create: {
        assetTag:      'NT-001',
        serialNumber:  'SN-NT-001-2020',
        name:          'Cisco Catalyst 2960-X',
        category:      'NETWORK',
        brand:         'Cisco',
        model:         'Catalyst 2960-X',
        specifications: '48-Port Gigabit Ethernet Switch with PoE+',
        purchaseDate:  new Date('2020-01-15'),
        warrantyExpiry: new Date('2025-01-15'),
        status:        'IN_USE',
        notes:         'Main office network switch - Server Room',
      },
    }),
    prisma.hardwareAsset.upsert({
      where:  { assetTag: 'NT-002' },
      update: {},
      create: {
        assetTag:      'NT-002',
        serialNumber:  'SN-NT-002-2021',
        name:          'Ubiquiti UniFi AP AC Pro',
        category:      'NETWORK',
        brand:         'Ubiquiti',
        model:         'UniFi AP AC Pro',
        specifications: 'Dual-band 802.11ac Wave 2 Access Point, 1750 Mbps',
        purchaseDate:  new Date('2021-03-22'),
        warrantyExpiry: new Date('2024-03-22'),
        status:        'UNDER_MAINTENANCE',
        notes:         'Firmware update issue - under repair',
      },
    }),
    prisma.hardwareAsset.upsert({
      where:  { assetTag: 'LT-004' },
      update: {},
      create: {
        assetTag:      'LT-004',
        serialNumber:  'SN-LT-004-2023',
        name:          'Apple MacBook Pro 14"',
        category:      'LAPTOP',
        brand:         'Apple',
        model:         'MacBook Pro 14-inch (M2 Pro)',
        specifications: 'Apple M2 Pro, 16GB Unified Memory, 512GB SSD',
        purchaseDate:  new Date('2023-05-01'),
        warrantyExpiry: new Date('2026-05-01'),
        status:        'AVAILABLE',
        notes:         'New device - ready for assignment',
      },
    }),
  ]);

  console.log(`✅ Created ${assets.length} hardware assets`);

  // ─── Software Licenses ───────────────────────────────────────────────────────
  const office365 = await prisma.softwareLicense.upsert({
    where:  { id: 'license-office-365' },
    update: {},
    create: {
      id:             'license-office-365',
      softwareName:   'Microsoft Office 365 Business Premium',
      licenseKey:     'XXXXX-XXXXX-XXXXX-XXXXX-O365P',
      vendor:         'Microsoft',
      seatsTotal:     50,
      seatsUsed:      3,
      purchaseDate:   new Date('2023-01-01'),
      expirationDate: new Date('2024-12-31'),
      status:         'EXPIRED',
      notes:          'Annual subscription - auto-renewal enabled',
    },
  });

  const windows11 = await prisma.softwareLicense.upsert({
    where:  { id: 'license-windows-11' },
    update: {},
    create: {
      id:             'license-windows-11',
      softwareName:   'Windows 11 Pro',
      licenseKey:     'XXXXX-XXXXX-XXXXX-XXXXX-W11PR',
      vendor:         'Microsoft',
      seatsTotal:     100,
      seatsUsed:      5,
      purchaseDate:   new Date('2022-01-01'),
      expirationDate: new Date('2027-01-01'),
      status:         'ACTIVE',
      notes:          'Volume license - OEM deployment',
    },
  });

  console.log(`✅ Created software licenses: ${office365.softwareName}, ${windows11.softwareName}`);

  // ─── Asset Assignments ───────────────────────────────────────────────────────
  const [alice, bob, carol, david] = employees;

  const assignment1 = await prisma.assetAssignment.create({
    data: {
      assetId:          assets[0].id, // LT-001
      employeeId:       alice.id,
      type:             'CHECK_OUT',
      handoverDate:     new Date('2022-03-20'),
      handoverByUserId: admin.id,
      handoverNotes:    'Initial assignment to IT engineer. Asset inspected and in good condition.',
      status:           'ACTIVE',
    },
  });

  const assignment2 = await prisma.assetAssignment.create({
    data: {
      assetId:          assets[1].id, // LT-002
      employeeId:       bob.id,
      type:             'CHECK_OUT',
      handoverDate:     new Date('2022-06-25'),
      handoverByUserId: technician.id,
      handoverNotes:    'Assigned to Finance analyst. Includes laptop bag.',
      status:           'ACTIVE',
    },
  });

  const assignment3 = await prisma.assetAssignment.create({
    data: {
      assetId:          assets[2].id, // LT-003
      employeeId:       carol.id,
      type:             'CHECK_OUT',
      handoverDate:     new Date('2023-01-15'),
      handoverByUserId: admin.id,
      handoverNotes:    'Premium laptop assigned to Marketing Manager.',
      status:           'ACTIVE',
    },
  });

  const assignment4 = await prisma.assetAssignment.create({
    data: {
      assetId:          assets[3].id, // PC-001
      employeeId:       david.id,
      type:             'CHECK_OUT',
      handoverDate:     new Date('2021-08-10'),
      handoverByUserId: technician.id,
      handoverNotes:    'Desktop setup completed. Mouse and keyboard included.',
      status:           'ACTIVE',
    },
  });

  const assignment5 = await prisma.assetAssignment.create({
    data: {
      assetId:          assets[5].id, // MN-001
      employeeId:       alice.id,
      type:             'CHECK_OUT',
      handoverDate:     new Date('2022-03-20'),
      handoverByUserId: admin.id,
      handoverNotes:    'External monitor paired with LT-001.',
      status:           'ACTIVE',
    },
  });

  console.log(`✅ Created ${5} asset assignments`);

  // ─── License Assignments ─────────────────────────────────────────────────────
  await prisma.licenseAssignment.createMany({
    data: [
      {
        licenseId:      office365.id,
        employeeId:     alice.id,
        hardwareAssetId: assets[0].id,
        assignedDate:   new Date('2023-01-05'),
        notes:          'Primary Office 365 license for IT engineer',
        isActive:       true,
      },
      {
        licenseId:      office365.id,
        employeeId:     bob.id,
        hardwareAssetId: assets[1].id,
        assignedDate:   new Date('2023-01-05'),
        notes:          'Office 365 for Finance analyst',
        isActive:       true,
      },
      {
        licenseId:      office365.id,
        employeeId:     carol.id,
        hardwareAssetId: assets[2].id,
        assignedDate:   new Date('2023-01-10'),
        notes:          'Office 365 for Marketing Manager',
        isActive:       true,
      },
      {
        licenseId:      windows11.id,
        hardwareAssetId: assets[0].id,
        assignedDate:   new Date('2022-03-15'),
        notes:          'Windows 11 Pro OEM on LT-001',
        isActive:       true,
      },
      {
        licenseId:      windows11.id,
        hardwareAssetId: assets[1].id,
        assignedDate:   new Date('2022-06-20'),
        notes:          'Windows 11 Pro OEM on LT-002',
        isActive:       true,
      },
    ],
  });

  console.log('✅ Created license assignments');

  // ─── Maintenance Log ─────────────────────────────────────────────────────────
  await prisma.maintenanceLog.create({
    data: {
      assetId:          assets[8].id, // NT-002 (UniFi AP)
      issueDescription: 'Device stuck in firmware update loop. Unable to connect to network controller. Required factory reset and manual firmware flash.',
      repairCost:       0,
      serviceProvider:  'Internal IT Team',
      startDate:        new Date('2024-01-08'),
      completedDate:    null,
      status:           'IN_PROGRESS',
      notes:            'Waiting for replacement firmware file from vendor. ETA: next week.',
    },
  });

  console.log('✅ Created maintenance log');

  console.log('\n🎉 Database seeded successfully!');
  console.log('─────────────────────────────────────');
  console.log('Login credentials:');
  console.log('  Admin     → username: admin  | password: Admin@123');
  console.log('  Technician → username: it01  | password: IT@123456');
  console.log('─────────────────────────────────────');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Seed error:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
