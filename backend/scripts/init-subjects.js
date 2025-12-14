/**
 * Initialize Default Subjects
 * Creates default UPSC subjects in the database
 */

const mongoose = require('mongoose');
const Subject = require('../src/models/subject.model');
const User = require('../src/models/user.model');
require('dotenv').config();

const defaultSubjects = [
  {
    name: "General Studies Paper 1",
    code: "GS1",
    description: "History, Geography, Art & Culture, Indian Heritage and Civilization"
  },
  {
    name: "General Studies Paper 2",
    code: "GS2",
    description: "Governance, Constitution, Polity, Social Justice and International Relations"
  },
  {
    name: "General Studies Paper 3",
    code: "GS3",
    description: "Technology, Economic Development, Bio-diversity, Environment, Security and Disaster Management"
  },
  {
    name: "General Studies Paper 4",
    code: "GS4",
    description: "Ethics, Integrity, and Aptitude"
  },
  {
    name: "Essay",
    code: "ESSAY",
    description: "Essay Writing Practice and Development"
  },
  {
    name: "CSAT",
    code: "CSAT",
    description: "Civil Services Aptitude Test - Paper 2"
  },
  {
    name: "Optional Subject - History",
    code: "HISTORY",
    description: "History Optional Subject for Mains"
  },
  {
    name: "Optional Subject - Geography",
    code: "GEOGRAPHY",
    description: "Geography Optional Subject for Mains"
  },
  {
    name: "Optional Subject - Public Administration",
    code: "PUBAD",
    description: "Public Administration Optional Subject for Mains"
  },
  {
    name: "Optional Subject - Political Science",
    code: "POLSCI",
    description: "Political Science and International Relations Optional"
  }
];

async function initializeSubjects() {
  try {
    console.log('🚀 Starting subject initialization...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/upsc-admin');
    console.log('✅ Connected to MongoDB');

    // Find an admin user to be the creator
    const adminUser = await User.findOne({ role: 'Admin' });
    if (!adminUser) {
      console.error('❌ No admin user found. Please create an admin user first.');
      process.exit(1);
    }

    console.log(`👤 Using admin user: ${adminUser.fullName} (${adminUser.email})`);

    // Check if subjects already exist
    const existingSubjects = await Subject.find({});
    if (existingSubjects.length > 0) {
      console.log(`⚠️  Found ${existingSubjects.length} existing subjects. Skipping initialization.`);
      console.log('💡 To reinitialize, delete existing subjects first.');
      process.exit(0);
    }

    // Create subjects
    const createdSubjects = [];
    for (const subjectData of defaultSubjects) {
      try {
        const subject = new Subject({
          ...subjectData,
          createdBy: adminUser._id,
          status: 'active'
        });
        
        await subject.save();
        createdSubjects.push(subject);
        console.log(`✅ Created subject: ${subject.name} (${subject.code})`);
        
      } catch (error) {
        if (error.code === 11000) {
          console.log(`⚠️  Subject ${subjectData.name} already exists, skipping...`);
        } else {
          console.error(`❌ Failed to create subject ${subjectData.name}:`, error.message);
        }
      }
    }

    console.log(`\n🎉 Successfully initialized ${createdSubjects.length} subjects!`);
    
    // Display summary
    console.log('\n📋 Created Subjects:');
    createdSubjects.forEach(subject => {
      console.log(`   • ${subject.name} (${subject.code})`);
    });

    // Get final statistics
    const totalSubjects = await Subject.countDocuments();
    const activeSubjects = await Subject.countDocuments({ status: 'active' });
    
    console.log(`\n📊 Database Statistics:`);
    console.log(`   • Total Subjects: ${totalSubjects}`);
    console.log(`   • Active Subjects: ${activeSubjects}`);
    console.log(`   • Inactive Subjects: ${totalSubjects - activeSubjects}`);

  } catch (error) {
    console.error('❌ Initialization failed:', error.message);
    process.exit(1);
  } finally {
    // Close database connection
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

// Run initialization if this file is executed directly
if (require.main === module) {
  initializeSubjects();
}

module.exports = { initializeSubjects, defaultSubjects };
