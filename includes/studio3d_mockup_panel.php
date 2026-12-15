<?php
// includes/studio3d_mockup_panel.php
// "Download mockup" box for the tool pages (studio mode 'mockup'). Included by includes/studio3d.php.
?>
                <!-- Step 3: Download the mockup -->
                <div class="studio-step" id="stepMockup">
                    <h2 class="studio-step-title">3. Download your mockup</h2>
                    <div class="grid grid-cols-2 gap-2">
                        <label class="block">
                            <span class="block text-[11px] font-semibold text-gray-600 mb-1">View</span>
                            <select id="mockupView" class="w-full border border-gray-300 rounded-lg text-sm p-2 bg-white">
                                <option value="front">Front</option>
                                <option value="back">Back</option>
                                <option value="left">Left side</option>
                                <option value="right">Right side</option>
                                <option value="all">All 4 views (one sheet)</option>
                            </select>
                        </label>
                        <label class="block">
                            <span class="block text-[11px] font-semibold text-gray-600 mb-1">Background</span>
                            <select id="mockupBg" class="w-full border border-gray-300 rounded-lg text-sm p-2 bg-white">
                                <option value="#ffffff">White</option>
                                <option value="#f3f4f6">Light grey</option>
                                <option value="transparent">Transparent</option>
                            </select>
                        </label>
                    </div>
                    <button type="button" id="mockupDownloadBtn"
                        class="w-full mt-3 bg-secondary text-white py-2.5 rounded-xl text-sm font-bold hover:bg-secondary-light transition flex justify-center items-center gap-2">
                        <i class="fa-solid fa-download"></i> Download PNG mockup
                    </button>
                    <p id="mockupStatus" class="text-[11px] text-gray-500 mt-2" aria-live="polite">Free, no sign-up. High-resolution PNG (1600 &times; 1800 px).</p>
                </div>
                <script>
                    document.getElementById('mockupDownloadBtn').addEventListener('click', function () {
                        var status = document.getElementById('mockupStatus');
                        var ok = window.canvasManager && window.canvasManager.downloadMockup(
                            document.getElementById('mockupView').value,
                            document.getElementById('mockupBg').value
                        );
                        status.textContent = ok
                            ? 'Your mockup is downloading. Want it made for real? Choose sizes below.'
                            : 'The 3D model is still loading. Please try again in a moment.';
                    });
                </script>
