/**
 * Test script for SEO page creation functionality
 * This script tests if admin can successfully create SEO pages through the API
 */

const PAYLOAD_API_URL = process.env.VITE_PAYLOAD_API_URL || 'http://localhost:3002/api';

async function testSEOPageCreation() {
  console.log('🧪 Starting SEO Page Creation Test...\n');
  
  const testPage = {
    title: 'Тестовая SEO страница',
    slug: 'test-seo-page-' + Date.now(),
    metaTitle: 'Тестовая SEO страница | Balt-Set',
    metaDescription: 'Это тестовая страница для проверки функционала создания SEO страниц',
    keywords: 'тест, seo, страница',
    h1: 'Тестовая SEO страница',
    content: JSON.stringify({
      root: {
        type: 'root',
        children: [
          {
            type: 'heading',
            tag: 'h2',
            children: [{ text: 'Заголовок второго уровня' }]
          },
          {
            type: 'paragraph',
            children: [
              { text: 'Это тестовый контент страницы. ' },
              { text: 'Жирный текст', bold: true },
              { text: ' и ' },
              { text: 'курсивный текст', italic: true },
              { text: '.' }
            ]
          },
          {
            type: 'list',
            listType: 'bullet',
            children: [
              {
                type: 'listitem',
                children: [{ text: 'Первый пункт списка' }]
              },
              {
                type: 'listitem',
                children: [{ text: 'Второй пункт списка' }]
              },
              {
                type: 'listitem',
                children: [{ text: 'Третий пункт списка' }]
              }
            ]
          }
        ]
      }
    }),
    status: 'published'
  };

  try {
    console.log('📝 Creating test SEO page...');
    console.log('Title:', testPage.title);
    console.log('Slug:', testPage.slug);
    console.log('API URL:', `${PAYLOAD_API_URL}/seo-pages\n`);

    const response = await fetch(`${PAYLOAD_API_URL}/seo-pages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testPage)
    });

    const responseData = await response.json();

    if (response.ok) {
      console.log('✅ SUCCESS! SEO page created successfully!');
      console.log('\n📄 Created page details:');
      console.log('ID:', responseData.doc?.id || responseData.id);
      console.log('Title:', responseData.doc?.title || responseData.title);
      console.log('Slug:', responseData.doc?.slug || responseData.slug);
      console.log('Status:', responseData.doc?.status || responseData.status);
      console.log('\n🌐 Page URL:', `http://localhost:5173/seo/${testPage.slug}`);
      console.log('🔗 Admin URL:', 'http://localhost:5173/seo-builder');
      
      // Test fetching the created page
      console.log('\n🔍 Verifying page can be fetched...');
      const fetchResponse = await fetch(`${PAYLOAD_API_URL}/seo-pages/${responseData.doc?.id || responseData.id}`);
      if (fetchResponse.ok) {
        const fetchedPage = await fetchResponse.json();
        console.log('✅ Page successfully fetched!');
        console.log('Fetched title:', fetchedPage.title || fetchedPage.doc?.title);
      } else {
        console.log('⚠️  Warning: Could not fetch the created page');
      }

      return { success: true, page: responseData };
    } else {
      console.error('❌ FAILED! Could not create SEO page');
      console.error('Status:', response.status, response.statusText);
      console.error('Error details:', responseData);
      
      if (response.status === 404) {
        console.error('\n💡 Hint: Make sure Payload CMS is running on', PAYLOAD_API_URL);
        console.error('Start Payload CMS with: cd payload-cms-v2 && npm run dev');
      }
      
      return { success: false, error: responseData };
    }
  } catch (error) {
    console.error('❌ ERROR! Test failed with exception:');
    console.error(error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 Hint: Payload CMS server is not running!');
      console.error('Start it with: cd payload-cms-v2 && npm run dev');
    }
    
    return { success: false, error: error.message };
  }
}

async function testSEOPageList() {
  console.log('\n\n📋 Testing SEO pages list fetch...');
  
  try {
    const response = await fetch(`${PAYLOAD_API_URL}/seo-pages?limit=5&sort=-createdAt`);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Successfully fetched pages list');
      console.log('Total pages:', data.totalDocs || data.docs?.length || 0);
      console.log('Pages in response:', data.docs?.length || 0);
      
      if (data.docs && data.docs.length > 0) {
        console.log('\n📄 Recent pages:');
        data.docs.slice(0, 3).forEach((page, index) => {
          console.log(`${index + 1}. ${page.title} (${page.slug}) - ${page.status}`);
        });
      }
      
      return { success: true, data };
    } else {
      console.error('❌ Failed to fetch pages list');
      console.error('Status:', response.status);
      return { success: false };
    }
  } catch (error) {
    console.error('❌ Error fetching pages list:', error.message);
    return { success: false, error: error.message };
  }
}

// Run the tests
async function runAllTests() {
  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║       SEO PAGE CREATION FUNCTIONALITY TEST             ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');
  
  const results = {
    creation: await testSEOPageCreation(),
    listing: await testSEOPageList()
  };
  
  console.log('\n\n╔════════════════════════════════════════════════════════╗');
  console.log('║                   TEST RESULTS                         ║');
  console.log('╚════════════════════════════════════════════════════════╝');
  console.log('Page Creation:', results.creation.success ? '✅ PASS' : '❌ FAIL');
  console.log('Pages Listing:', results.listing.success ? '✅ PASS' : '❌ FAIL');
  console.log('\nOverall:', (results.creation.success && results.listing.success) ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED');
  
  if (!results.creation.success || !results.listing.success) {
    console.log('\n💡 Troubleshooting tips:');
    console.log('1. Make sure Payload CMS is running: cd payload-cms-v2 && npm run dev');
    console.log('2. Check if the API URL is correct:', PAYLOAD_API_URL);
    console.log('3. Verify the seo-pages collection exists in Payload CMS');
    console.log('4. Check browser console for any CORS errors');
  }
}

// Check if running in Node.js or browser
if (typeof window === 'undefined') {
  // Node.js environment
  runAllTests();
} else {
  // Browser environment
  console.log('This script is meant to be run in Node.js');
  console.log('Run with: node test-seo-page-creation.js');
}

// Export for browser usage
if (typeof window !== 'undefined') {
  window.testSEOPageCreation = testSEOPageCreation;
  window.testSEOPageList = testSEOPageList;
  window.runAllTests = runAllTests;
}
