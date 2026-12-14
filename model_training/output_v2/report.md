# SkinDisNet tf_efficientnet_b2.ns_jft_in1k (run 2, anti-overfitting) results

## train (1205 images): accuracy 54.44%, macro-F1 0.518
```
                       precision    recall  f1-score   support

    Atopic Dermatitis      0.256     0.680     0.372        50
   Contact Dermatitis      0.585     0.351     0.439       322
               Eczema      0.712     0.433     0.539       337
              Scabies      0.570     0.901     0.699       243
Seborrheic Dermatitis      0.375     0.873     0.525        55
       Tinea Corporis      0.593     0.485     0.533       198

             accuracy                          0.544      1205
            macro avg      0.515     0.620     0.518      1205
         weighted avg      0.596     0.544     0.536      1205
```

## val (264 images): accuracy 39.77%, macro-F1 0.355
```
                       precision    recall  f1-score   support

    Atopic Dermatitis      0.133     0.400     0.200        10
   Contact Dermatitis      0.489     0.253     0.333        87
               Eczema      0.500     0.329     0.397        82
              Scabies      0.522     0.878     0.655        41
Seborrheic Dermatitis      0.174     0.267     0.211        15
       Tinea Corporis      0.279     0.414     0.333        29

             accuracy                          0.398       264
            macro avg      0.349     0.423     0.355       264
         weighted avg      0.443     0.398     0.391       264
```

## test (241 images): accuracy 43.57%, macro-F1 0.381
```
                       precision    recall  f1-score   support

    Atopic Dermatitis      0.154     0.400     0.222        10
   Contact Dermatitis      0.484     0.221     0.303        68
               Eczema      0.194     0.149     0.169        47
              Scabies      0.662     0.898     0.763        59
Seborrheic Dermatitis      0.257     1.000     0.409         9
       Tinea Corporis      0.515     0.354     0.420        48

             accuracy                          0.436       241
            macro avg      0.378     0.504     0.381       241
         weighted avg      0.455     0.436     0.413       241
```

Test confusion matrix (rows = true, columns = predicted):
```
                       Atopic Dermatitis  Contact Dermatitis  Eczema  Scabies  Seborrheic Dermatitis  Tinea Corporis
Atopic Dermatitis                      4                   0       0        2                      2               2
Contact Dermatitis                     4                  15      26        9                      3              11
Eczema                                 6                  10       7       12                      9               3
Scabies                                3                   0       1       53                      2               0
Seborrheic Dermatitis                  0                   0       0        0                      9               0
Tinea Corporis                         9                   6       2        4                     10              17
```
