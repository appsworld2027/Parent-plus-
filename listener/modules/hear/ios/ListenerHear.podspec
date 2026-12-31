Pod::Spec.new do |s|
  s.name = 'ListenerHear'
  s.version = '1.0.0'
  s.summary = 'The engines that write down what the recorder hears, on the phone.'
  s.license = 'UNLICENSED'
  s.author = 'Coach Plus'
  s.homepage = 'docs/product/class-listener/CONTRACT.md'
  s.platforms = { :ios => '16.4' }
  s.swift_version = '5.9'
  s.source = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.dependency 'ListenerRecorder'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
  s.source_files = '*.swift', 'Core/**/*.swift'
  s.frameworks = 'AVFoundation', 'Speech'
  # Put there by scripts/listener/ios-fetch.sh, checked by hash, never in Git. Without them the app builds and Shruti is greyed out.
  if File.exist?(File.join(__dir__, 'Vendor', 'Cactus.xcframework'))
    s.vendored_frameworks = 'Vendor/Cactus.xcframework'
    s.libraries = 'c++'
    s.resources = 'Vendor/shruti.cact'
  end
end
